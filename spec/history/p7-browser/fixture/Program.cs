using System.Diagnostics;
using System.Text.Json;
using System.Text.RegularExpressions;

record Post(string Id, string Text);
record Result(string State, string? Viewer, Post[]? Posts, int Duplicates, int Skipped, bool Complete)
{
    public void Validate()
    {
        if (State is "layout" or "login" or "verification" or "changed" && Viewer == null && Posts == null) return;
        if (State != "ready" || Viewer != "robin" || Posts is not {Length: <=20} ||
            Duplicates < 0 || Skipped < 0 || (long)Duplicates + Skipped + Posts.Length > 50 ||
            Posts.Any(p => !Regex.IsMatch(p.Id, @"\A[0-9]{1,8}\z") ||
                string.IsNullOrWhiteSpace(p.Text) || p.Text.Length > 512) ||
            Posts.Select(p => p.Id).Distinct().Count() != Posts.Length || Complete && Skipped > 0)
            throw new InvalidDataException();
    }
}

// The only candidate host operation is Refresh. Scenarios and the delivery barrier are test inputs.
sealed class Reader(Browser browser)
{
    public Result? Saved { get; private set; }
    public DateTimeOffset? LastSuccess { get; private set; }
    int generation;
    public void Disconnect() { generation++; Saved = null; LastSuccess = null; }
    public async Task<string> Refresh(string scenario, Task? delivery = null, CancellationToken cancel = default)
    {
        int current = ++generation;
        if (scenario == "offline") return "offline";
        await browser.Navigate(scenario);
        var result = await browser.Observe();
        if (delivery != null) await delivery;
        if (current != generation || cancel.IsCancellationRequested) return "cancelled";
        if (result.State == "ready") {
            Saved = result;
            LastSuccess = DateTimeOffset.UtcNow;
        } else if (result.State != "layout") Disconnect();
        return result.State;
    }
}

static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        int code = 1;
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
        Application.Idle += Run;
        Application.Run();
        return code;

        async void Run(object? sender, EventArgs e)
        {
            Application.Idle -= Run;
            try {
                bool interactive = args.Contains("--interactive");
                if (interactive && MessageBox.Show(
                    "Twitter prohibits website automation and may permanently suspend your account. " +
                    "Do not use an account you care about.\n\n" +
                    "This local demonstration uses fictional accounts only. Run both browser tests?",
                    "Local reader experiment", MessageBoxButtons.OKCancel, MessageBoxIcon.Warning,
                    MessageBoxDefaultButton.Button2) != DialogResult.OK) {
                    code = 0;
                    return;
                }
                foreach (string engine in new[] {"webview", "chromium"}) {
                    var directory = Directory.CreateTempSubdirectory("garden-reader-");
                    try {
                        await Exercise(engine, directory.FullName, interactive,
                            args.Contains("--demo"), false);
                        await Exercise(engine, directory.FullName, false, false, true);
                    } finally {
                        for (int i = 0; ; i++) {
                            try { directory.Delete(true); break; }
                            catch (IOException) when (i < 20) { await Task.Delay(250); }
                        }
                    }
                }
                code = 0;
            } catch (Exception ex) {
                Console.Error.WriteLine(ex);
            } finally { Application.ExitThread(); }
        }
    }
    static void Check(bool ok, string name)
    {
        if (!ok) throw new InvalidOperationException(name);
    }
    static (double memory, double cpu) Sample(int[] ids)
    {
        double memory = 0, cpu = 0;
        foreach (int id in ids.Distinct()) {
            try {
                using var p = Process.GetProcessById(id);
                memory += p.WorkingSet64 / 1048576.0;
                cpu += p.TotalProcessorTime.TotalMilliseconds;
            } catch (ArgumentException) { }
        }
        return (memory, cpu);
    }

    static async Task Exercise(string engine, string path, bool interactive, bool demo, bool restart)
    {
        Browser b = engine == "webview" ? new EdgeView() : new ManagedBrowser();
        var timer = Stopwatch.StartNew();
        var seen = new HashSet<int>();
        try {
            await b.Start(path, interactive || demo);
            await b.Navigate("start");
            Check((await b.Observe()).State == "login", "fresh or signed-out profile");
            var startup = timer.ElapsedMilliseconds;
            seen.UnionWith(await b.Processes());
            if (restart) {
                await b.CrashRenderer();
                Console.WriteLine($"{engine} restart signed out, renderer failure detected");
                return;
            }

            if (interactive) {
                using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(2));
                while ((await b.Observe()).State == "login") await Task.Delay(250, timeout.Token);
            } else {
                if (demo) await Task.Delay(1200);
                await b.Click();
            }
            if (interactive || demo) await b.Background();
            var reader = new Reader(b);
            var times = new List<long>();
            for (int i = 0; i < 5; i++) {
                timer.Restart();
                Check(await reader.Refresh("feed") == "ready", "refresh");
                times.Add(timer.ElapsedMilliseconds);
                Check(reader.Saved is { Posts.Length: 3, Duplicates: 1, Skipped: 2, Complete: false },
                    "normalization");
                Check(reader.Saved!.Posts![1].Text.Contains("<b>"), "text stays literal");
            }
            await Task.Delay(5000);
            var ids = await b.Processes();
            seen.UnionWith(ids);
            var start = Sample(ids);
            int requests = b.Requests;
            await Task.Delay(2000);
            var end = Sample(ids);
            var finalIds = await b.Processes();
            seen.UnionWith(finalIds);
            var stable = ids.ToHashSet().SetEquals(finalIds);
            Check(requests == b.Requests, "idle navigation");
            Console.WriteLine(JsonSerializer.Serialize(new {
                engine, startup, refresh = times, processes = ids.Length, workingSetMiB = Math.Round(end.memory),
                cpuMsOver2s = stable ? Math.Round(end.cpu - start.cpu) : (double?)null,
                idleDocuments = b.Requests - requests
            }));

            var previous = reader.Saved;
            var last = reader.LastSuccess;
            Check(await reader.Refresh("offline") == "offline" && requests == b.Requests, "offline gate");
            Check(await reader.Refresh("drift") == "layout" && reader.Saved == previous &&
                reader.LastSuccess == last, "stale snapshot");
            if (interactive) MessageBox.Show(
                $"Showing {previous!.Posts!.Length} saved posts from {last:t}. " +
                "The page layout changed, so the latest refresh failed.",
                "Local reader experiment");
            Check(await reader.Refresh("many") == "ready" && reader.Saved is {Posts.Length: 20, Complete:false}, "cap");
            Check(await reader.Refresh("verify") == "verification" && reader.Saved == null, "challenge");
            await reader.Refresh("feed");
            var barrier = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            using var cancel = new CancellationTokenSource();
            var pending = reader.Refresh("many", barrier.Task, cancel.Token);
            cancel.Cancel();
            barrier.SetResult();
            Check(await pending == "cancelled" && reader.Saved?.Posts?.Length == 3, "cancel");
            await b.Switch();
            Check(await reader.Refresh("feed") == "changed" && reader.Saved == null, "viewer");
            await b.Logout();
            Check(await reader.Refresh("feed") == "login" && reader.LastSuccess == null, "logout");
            seen.UnionWith(await b.Processes());
        } finally {
            timer.Restart();
            await b.DisposeAsync();
            while (Sample(seen.ToArray()).memory > 0 && timer.ElapsedMilliseconds < 10000) await Task.Delay(100);
            Check(Sample(seen.ToArray()).memory == 0, "browser processes still running");
            Console.WriteLine($"{engine} cleanup {timer.ElapsedMilliseconds} ms, no sampled processes remain");
        }
    }
}
