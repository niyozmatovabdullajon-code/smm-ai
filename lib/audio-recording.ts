type Handlers = {
  onStart: () => void
  onTick: (seconds: number) => void
  onAudio: (audio: Blob) => void
  onError: (message: string) => void
}

// A normal stop collects the last chunk. Leaving the editor discards the recording.
export function startRecording(handlers: Handlers) {
  let cancelled = false
  let recorder: MediaRecorder | undefined
  let stream: MediaStream | undefined
  let timer: ReturnType<typeof setInterval> | undefined

  function release() {
    clearInterval(timer)
    stream?.getTracks().forEach((track) => track.stop())
    stream = undefined
  }

  function stop() {
    try {
      if (recorder && recorder.state !== 'inactive') recorder.stop()
    } finally {
      release()
    }
  }

  function cancel() {
    cancelled = true
    if (recorder) {
      recorder.onstop = null
      recorder.ondataavailable = null
      recorder.onerror = null
    }
    stop()
  }

  async function begin() {
    try {
      if (cancelled) return
      stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true } })
      // The permission prompt may resolve after navigation.
      if (cancelled) return release()
      const chunks: Blob[] = []
      const active = new MediaRecorder(stream)
      recorder = active
      active.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data)
      }
      active.onerror = () => {
        cancel()
        handlers.onError('Ovoz yozishda xatolik yuz berdi.')
      }
      active.onstop = () => {
        release()
        if (!cancelled) handlers.onAudio(new Blob(chunks, { type: active.mimeType }))
      }
      active.start()
      handlers.onStart()
      const start = Date.now()
      timer = setInterval(() => {
        const seconds = Math.floor((Date.now() - start) / 1000)
        handlers.onTick(seconds)
        if (seconds >= 180) stop()
      }, 500)
    } catch {
      if (cancelled) return
      cancel()
      handlers.onError('Yozuv boshlanmadi. Mikrofon ruxsatini tekshiring yoki audio fayl yuklang.')
    }
  }

  queueMicrotask(begin)
  return { stop, cancel }
}
