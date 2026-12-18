using Microsoft.Playwright;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Text;
using System.Text.Json;

abstract class Browser : IAsyncDisposable
{
    protected const string Origin = "https://garden.invalid/";
    protected static readonly string Html = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "fixture.html"));
    static readonly string Probe = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "observe.js"));
    public int Requests { get; protected set; }
    public abstract Task Start(string directory, bool interactive);
    public abstract Task Navigate(string scenario);
    protected abstract Task<string> Script(string expression);
    public abstract Task<int[]> Processes();
    public abstract ValueTask DisposeAsync();
    public abstract Task Background();
    public abstract Task CrashRenderer();

    public Task Click() => Script("document.querySelector('button').click()");
    public Task Switch() => Script("localStorage.persona='wren'");
    public Task Logout() => Script("localStorage.clear()");
    public async Task<Result> Observe()
    {
        var json = await Script(Probe);
        if (json.Length > 65536) throw new InvalidDataException();
        var result = JsonSerializer.Deserialize<Result>(json, JsonSerializerOptions.Web)!;
        result.Validate();
        return result;
    }
}

sealed class EdgeView : Browser
{
    readonly Form window = new() { Width = 740, Height = 520, Text = "Local reader experiment" };
    readonly WebView2 view = new() { Dock = DockStyle.Fill };
    CoreWebView2 Core => view.CoreWebView2;
    public override async Task Start(string directory, bool interactive)
    {
        window.Controls.Add(view);
        _ = window.Handle;
        _ = view.Handle;
        var environment = await CoreWebView2Environment.CreateAsync(null, directory);
        await view.EnsureCoreWebView2Async(environment);
        Core.Settings.AreHostObjectsAllowed = false;
        Core.Settings.IsWebMessageEnabled = false;
        Core.Settings.AreDevToolsEnabled = false;
        Core.Settings.AreDefaultContextMenusEnabled = false;
        Core.NewWindowRequested += (_, e) => e.Handled = true;
        Core.PermissionRequested += (_, e) => e.State = CoreWebView2PermissionState.Deny;
        Core.DownloadStarting += (_, e) => e.Cancel = true;
        Core.NavigationStarting += (_, e) => e.Cancel = !e.Uri.StartsWith(Origin, StringComparison.Ordinal);
        Core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
        Core.WebResourceRequested += (_, e) => {
            bool allowed = e.ResourceContext == CoreWebView2WebResourceContext.Document &&
                e.Request.Uri.StartsWith(Origin, StringComparison.Ordinal);
            if (allowed) Requests++;
            e.Response = environment.CreateWebResourceResponse(
                new MemoryStream(Encoding.UTF8.GetBytes(allowed ? Html : "")),
                allowed ? 200 : 403, allowed ? "OK" : "Denied",
                "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
        };
        if (interactive) window.Show();
    }

    public override async Task Navigate(string scenario)
    {
        var loaded = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        void Complete(object? sender, CoreWebView2NavigationCompletedEventArgs args)
        {
            if (args.IsSuccess) loaded.TrySetResult();
            else loaded.TrySetException(new IOException(args.WebErrorStatus.ToString()));
        }
        Core.NavigationCompleted += Complete;
        try {
            Core.Navigate(Origin + "?" + scenario);
            await loaded.Task.WaitAsync(TimeSpan.FromSeconds(8));
        } finally { Core.NavigationCompleted -= Complete; }
    }
    protected override Task<string> Script(string expression) => Core.ExecuteScriptAsync(expression);
    public override Task<int[]> Processes() => Task.FromResult(
        Core.Environment.GetProcessInfos().Select(info => info.ProcessId).ToArray());
    public override Task Background() { window.Hide(); return Task.CompletedTask; }
    public override async Task CrashRenderer()
    {
        var crashed = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        Core.ProcessFailed += (_, e) => {
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited)
                crashed.TrySetResult();
        };
        _ = Core.CallDevToolsProtocolMethodAsync("Page.crash", "{}");
        await crashed.Task.WaitAsync(TimeSpan.FromSeconds(8));
    }
    public override ValueTask DisposeAsync() { window.Dispose(); return ValueTask.CompletedTask; }
}

sealed class ManagedBrowser : Browser
{
    IPlaywright? driver;
    IBrowserContext? context;
    IPage page = null!;
    ICDPSession session = null!;
    public override async Task Start(string directory, bool interactive)
    {
        driver = await Playwright.CreateAsync();
        context = await driver.Chromium.LaunchPersistentContextAsync(directory, new() {
            Headless = !interactive, ChromiumSandbox = true,
            ServiceWorkers = ServiceWorkerPolicy.Block, AcceptDownloads = false,
            ExecutablePath = Environment.GetEnvironmentVariable("P7_CHROMIUM")
        });
        await context.RouteAsync("**/*", route => {
            if (!route.Request.IsNavigationRequest || !route.Request.Url.StartsWith(Origin, StringComparison.Ordinal))
                return route.AbortAsync();
            Requests++;
            return route.FulfillAsync(new() { ContentType = "text/html", Body = Html });
        });
        page = context.Pages.First();
        page.SetDefaultTimeout(8000);
        session = await context.Browser!.NewBrowserCDPSessionAsync();
    }
    public override Task Navigate(string scenario) => page.GotoAsync(Origin + "?" + scenario);
    protected override async Task<string> Script(string expression) =>
        JsonSerializer.Serialize(await page.EvaluateAsync<JsonElement?>(expression));
    public override async Task<int[]> Processes()
    {
        var data = await session.SendAsync("SystemInfo.getProcessInfo");
        return data!.Value.GetProperty("processInfo").EnumerateArray()
            .Select(item => item.GetProperty("id").GetInt32()).ToArray();
    }
    public override async Task Background()
    {
        var data = await session.SendAsync("Target.getTargets");
        var target = data!.Value.GetProperty("targetInfos").EnumerateArray()
            .First(item => item.GetProperty("type").GetString() == "page");
        var window = await session.SendAsync("Browser.getWindowForTarget", new() {
            ["targetId"] = target.GetProperty("targetId").GetString()!
        });
        await session.SendAsync("Browser.setWindowBounds", new() {
            ["windowId"] = window!.Value.GetProperty("windowId").GetInt32(),
            ["bounds"] = new { windowState = "minimized" }
        });
    }
    public override async Task CrashRenderer()
    {
        var crashed = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        page.Crash += (_, _) => crashed.TrySetResult();
        var client = await context!.NewCDPSessionAsync(page);
        _ = client.SendAsync("Page.crash");
        await crashed.Task.WaitAsync(TimeSpan.FromSeconds(8));
    }
    public override async ValueTask DisposeAsync()
    {
        try { if (context != null) await context.CloseAsync(); }
        finally { driver?.Dispose(); }
    }
}
