//! Windows Credential Manager can lose read-after-write ordering between threads.
//! Keep OS calls on one worker. No credentials are cached in the application.
#[cfg(not(target_os = "windows"))]
pub(crate) use keyring::Entry;

#[cfg(target_os = "windows")]
pub(crate) use windows::Entry;

#[cfg(target_os = "windows")]
mod windows {
    use keyring::{Error, Result};
    use std::sync::{
        mpsc::{sync_channel, SyncSender},
        Arc, LazyLock,
    };

    type Job = Box<dyn FnOnce() + Send>;
    static WORKER: LazyLock<Option<SyncSender<Job>>> = LazyLock::new(|| {
        let (send, recv) = sync_channel::<Job>(0);
        std::thread::Builder::new()
            .name("native-credentials".into())
            .spawn(move || {
                while let Ok(job) = recv.recv() {
                    job();
                }
            })
            .ok()?;
        Some(send)
    });

    fn run<T: Send + 'static>(operation: impl FnOnce() -> Result<T> + Send + 'static) -> Result<T> {
        let (reply, result) = sync_channel(1);
        WORKER
            .as_ref()
            .ok_or(Error::NoDefaultStore)?
            .send(Box::new(move || {
                let _ = reply.send(operation());
            }))
            .map_err(|_| Error::NoDefaultStore)?;
        result.recv().map_err(|_| Error::NoDefaultStore)?
    }

    pub(crate) struct Entry(Arc<keyring::Entry>);
    impl Entry {
        pub(crate) fn new(service: &str, user: &str) -> Result<Self> {
            let service = service.to_owned();
            let user = user.to_owned();
            run(move || keyring::Entry::new(&service, &user).map(|entry| Self(Arc::new(entry))))
        }

        pub(crate) fn set_password(&self, password: &str) -> Result<()> {
            let entry = self.0.clone();
            let password = password.to_owned();
            run(move || entry.set_password(&password))
        }

        pub(crate) fn get_password(&self) -> Result<String> {
            let entry = self.0.clone();
            run(move || entry.get_password())
        }

        pub(crate) fn set_secret(&self, secret: &[u8]) -> Result<()> {
            let entry = self.0.clone();
            let secret = secret.to_owned();
            run(move || entry.set_secret(&secret))
        }

        pub(crate) fn get_secret(&self) -> Result<Vec<u8>> {
            let entry = self.0.clone();
            run(move || entry.get_secret())
        }

        pub(crate) fn delete_credential(&self) -> Result<()> {
            let entry = self.0.clone();
            run(move || entry.delete_credential())
        }
    }
}
