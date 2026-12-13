// In-browser camera capture with a face guide.
export function setupCamera(onCapture) {
  const dlg = document.getElementById('camera');
  const video = document.getElementById('cam-video');
  const tip = document.getElementById('cam-tip');
  let stream = null, facing = 'user';

  async function start() {
    stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false,
      });
      video.srcObject = stream;
      video.classList.toggle('mirror', facing === 'user');
      await video.play();
      tip.textContent = 'Fit your face inside the oval. Stand in front of a plain wall and face a window.';
    } catch (e) {
      tip.textContent = e.name === 'NotAllowedError'
        ? 'Camera access was blocked. Allow the camera in your browser settings, or upload a photo instead.'
        : 'No camera found. Upload a photo instead.';
    }
  }
  function stop() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  function close() { stop(); dlg.close(); }

  document.getElementById('camera-btn').addEventListener('click', () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      document.getElementById('file-input').setAttribute('capture', 'user');
      document.getElementById('file-input').click();
      return;
    }
    dlg.showModal();
    start();
  });
  document.getElementById('cam-close').addEventListener('click', close);
  dlg.addEventListener('cancel', stop);
  document.getElementById('cam-flip').addEventListener('click', () => { facing = facing === 'user' ? 'environment' : 'user'; start(); });
  document.getElementById('cam-shoot').addEventListener('click', () => {
    if (!video.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = video.videoWidth; c.height = video.videoHeight;
    c.getContext('2d').drawImage(video, 0, 0); // un-mirrored, like a real camera
    close();
    onCapture(c);
  });
}
