(function () {
  const assets = new URL('../vendor/voz/', document.currentScript.src);
  let modelPromise;

  function loadModel() {
    if (modelPromise) return modelPromise;
    modelPromise = new Promise((resolve, reject) => {
      if (window.Vosk) return resolve();
      const script = document.createElement('script');
      script.src = new URL('vosk-0.0.8.js', assets);
      script.onload = resolve;
      script.onerror = () => { script.remove(); reject(new Error('Motor de voz no disponible')); };
      document.head.append(script);
    }).then(() => new Promise((resolve, reject) => {
      const model = new window.Vosk.Model(new URL('vosk-model-small-es-0.42.tar.gz', assets).href, -2);
      const deadline = setTimeout(fail, 75000);
      function fail() {
        clearTimeout(deadline);
        model.removeEventListener('error', fail);
        model.terminate();
        reject(new Error('No se pudo cargar el modelo de voz'));
      }
      model.addEventListener('error', fail, { once: true });
      model.on('load', ({ result }) => {
        if (!result) return fail();
        clearTimeout(deadline);
        model.removeEventListener('error', fail);
        resolve(model);
      });
    })).catch(error => {
      modelPromise = null;
      throw error;
    });
    return modelPromise;
  }

  function decode(model, audio) {
    return new Promise((resolve, reject) => {
      const recognizer = new model.KaldiRecognizer(audio.sampleRate);
      const samples = audio.getChannelData(0);
      const chunk = audio.sampleRate / 2;
      const text = [];
      let pending = Math.ceil(samples.length / chunk) + 1;
      const timeout = setTimeout(() => {
        recognizer.remove();
        reject(new Error('No se pudo transcribir el audio'));
      }, 15000);
      function tick() {
        if (--pending) return;
        clearTimeout(timeout);
        recognizer.remove();
        resolve(text.join(' '));
      }
      recognizer.on('result', ({ result }) => {
        if (result.text) text.push(result.text);
        tick();
      });
      recognizer.on('partialresult', tick);
      for (let start = 0; start < samples.length; start += chunk) {
        recognizer.acceptWaveformFloat(samples.subarray(start, start + chunk), audio.sampleRate);
      }
      recognizer.retrieveFinalResult();
    });
  }

  window.MdtLocalVoice = class {
    async start() {
      this.active = true;
      let model;
      try {
        model = await loadModel();
      } catch {
        if (this.active) this.end('local-model');
        return;
      }
      if (!this.active) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
        if (!this.active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        this.stream = stream;
        const chunks = [];
        this.recorder = new MediaRecorder(stream);
        this.recorder.ondataavailable = event => chunks.push(event.data);
        this.recorder.onerror = () => this.end('audio-capture');
        this.recorder.onstop = async () => {
          if (!this.active) return;
          this.releaseMic();
          this.onprocessing?.();
          try {
            const recording = new Blob(chunks, { type: this.recorder.mimeType });
            const buffer = await recording.arrayBuffer();
            if (!buffer.byteLength) return this.end('no-speech');
            const audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(buffer);
            const transcript = await decode(model, audio);
            if (!this.active) return;
            if (transcript) this.onresult?.({ results: [[{ transcript }]] });
            this.end(transcript ? undefined : 'no-speech');
          } catch {
            if (this.active) this.end('local-voice');
          }
        };
        this.recorder.start();
        this.onaudiostart?.();
      } catch (error) {
        if (this.active) this.end(error.name === 'NotAllowedError' ? 'not-allowed' : 'audio-capture');
      }
    }

    stop() {
      if (this.recorder?.state === 'recording') this.recorder.stop();
      else if (!this.recorder) this.abort();
    }

    abort() {
      if (!this.active) return;
      this.end('aborted');
    }

    releaseMic() {
      this.stream?.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    end(error) {
      this.active = false;
      this.releaseMic();
      if (error) this.onerror?.({ error });
      this.onend?.();
    }
  };
})();
