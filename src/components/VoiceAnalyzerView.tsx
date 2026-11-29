import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  FileAudio,
  Mic,
  Pause,
  Play,
  Sparkles,
  Square,
  UploadCloud,
  Volume2,
} from 'lucide-react';
import {
  AcousticMetrics,
  AnalysisResult,
  ContextFlags,
  RiskCategory,
  SampleScenario,
} from '../types';
import {
  SAMPLE_SCENARIOS,
  base64ToBlob,
  blobToBase64,
  extractAudioFeatures,
  synthesizeSampleWavBlob,
} from '../utils/audioAnalyzer';
import { apiUrl, parseJsonResponse } from '../utils/api';
import { WaveformVisualizer } from './WaveformVisualizer';

interface VoiceAnalyzerViewProps {
  aiConfigured: boolean;
  preferDemoMode: boolean;
  onAnalysisComplete: (result: AnalysisResult) => void;
}

const ACCEPTED_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg', '.webm'];
const MAX_FILE_BYTES = 18 * 1024 * 1024;

export const VoiceAnalyzerView: React.FC<VoiceAnalyzerViewProps> = ({
  aiConfigured,
  preferDemoMode,
  onAnalysisComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [selectedBlob, setSelectedBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('audio/wav');
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(0);
  const [sampleHintId, setSampleHintId] = useState<string | undefined>(undefined);

  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [metrics, setMetrics] = useState<AcousticMetrics | null>(null);
  const [decodeProgress, setDecodeProgress] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const [contextFlags, setContextFlags] = useState<ContextFlags>({
    urgentMoneyRequest: false,
    asksForOtpOrCredentials: false,
    createsPanicOrSecrecy: false,
    unverifiedCallerIdentity: true,
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingSampleTts, setIsGeneratingSampleTts] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [audioUrl]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const loadAudioBlob = async (
    blob: Blob,
    name: string,
    mime: string,
    hintId?: string,
    presetFlags?: ContextFlags
  ) => {
    setErrorMessage(null);
    setStatusMessage('Decoding audio waveform and extracting acoustic features...');
    setDecodeProgress(35);

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    const url = URL.createObjectURL(blob);
    setAudioUrl(url);
    setSelectedBlob(blob);
    setFileName(name);
    setMimeType(mime);
    setFileSizeBytes(blob.size);
    setSampleHintId(hintId);
    setIsPlaying(false);
    setPlaybackProgress(0);
    setCurrentTimeSec(0);

    if (presetFlags) {
      setContextFlags(presetFlags);
    }

    try {
      setDecodeProgress(70);
      const summary = await extractAudioFeatures(blob);
      setWaveformPeaks(summary.waveformPeaks);
      setMetrics(summary.metrics);
      setDecodeProgress(100);
      setStatusMessage(
        `Loaded "${name}" (${summary.metrics.durationSec.toFixed(1)}s · ${summary.metrics.sampleRate} Hz)`
      );
    } catch {
      setDecodeProgress(0);
      setErrorMessage(
        'Could not decode audio waveform in browser. Ensure the file is a valid MP3, WAV, or M4A recording.'
      );
      setStatusMessage(null);
    }
  };

  const handleFileSelection = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    const validExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const validMime = file.type.startsWith('audio/');

    if (!validExt && !validMime) {
      setErrorMessage('Invalid file type. Please upload an MP3, WAV, or M4A audio file.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage('File is larger than 18 MB. Please upload a shorter clip.');
      return;
    }

    const guessedMime =
      file.type ||
      (lowerName.endsWith('.mp3')
        ? 'audio/mpeg'
        : lowerName.endsWith('.m4a')
        ? 'audio/mp4'
        : lowerName.endsWith('.ogg')
        ? 'audio/ogg'
        : lowerName.endsWith('.webm')
        ? 'audio/webm'
        : 'audio/wav');

    await loadAudioBlob(file, file.name, guessedMime);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelection(file);
    }
  };

  const handleStartRecording = async () => {
    setErrorMessage(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage('Microphone recording is not supported in this browser environment.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeCandidate = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      const recorder = mimeCandidate
        ? new MediaRecorder(stream, { mimeType: mimeCandidate })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const outMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: outMime });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '-');
        void loadAudioBlob(blob, `mic-recording-${stamp}.webm`, outMime);
      };

      // Live visualizer via Web Audio AnalyserNode
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const drawMeter = () => {
        const canvas = liveCanvasRef.current;
        if (!canvas) return;
        const c = canvas.getContext('2d');
        if (!c) return;
        analyser.getByteFrequencyData(dataArray);
        c.clearRect(0, 0, canvas.width, canvas.height);
        const barW = canvas.width / dataArray.length;
        for (let i = 0; i < dataArray.length; i++) {
          const h = Math.max(4, (dataArray[i] / 255) * canvas.height);
          c.fillStyle = i % 2 === 0 ? '#3b82f6' : '#8b5cf6';
          c.fillRect(i * barW + 1, (canvas.height - h) / 2, Math.max(2, barW - 2), h);
        }
        rafRef.current = requestAnimationFrame(drawMeter);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingSeconds(0);
      setIsRecording(true);
      drawMeter();
    } catch {
      setErrorMessage(
        'Microphone permission was denied or unavailable. You can still upload an audio file or load a sample scenario.'
      );
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleLoadSample = async (scenario: SampleScenario, useLiveTts = false) => {
    setErrorMessage(null);
    if (useLiveTts && aiConfigured) {
      setIsGeneratingSampleTts(scenario.id);
      setStatusMessage(`Synthesizing spoken demo "${scenario.title}" via Gemini TTS...`);
      try {
        const resp = await fetch(apiUrl('/api/sample-tts'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            script: scenario.script,
            style: scenario.ttsStyle,
            voiceName: scenario.voiceName,
          }),
        });
        const data = await parseJsonResponse<{ audioBase64?: string; mimeType?: string }>(resp);
        if (!data.audioBase64) {
          throw new Error('Could not generate spoken demo.');
        }
        const wavBlob = base64ToBlob(data.audioBase64, data.mimeType || 'audio/wav');
        await loadAudioBlob(
          wavBlob,
          `${scenario.title.toLowerCase().replace(/\s+/g, '-')}-demo.wav`,
          'audio/wav',
          scenario.id,
          scenario.defaultFlags
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'TTS sample failed';
        setErrorMessage(msg);
      } finally {
        setIsGeneratingSampleTts(null);
      }
      return;
    }

    const blob = synthesizeSampleWavBlob(scenario);
    await loadAudioBlob(
      blob,
      `${scenario.title.toLowerCase().replace(/\s+/g, '-')}-sample.wav`,
      'audio/wav',
      scenario.id,
      scenario.defaultFlags
    );
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      void audio.play();
      setIsPlaying(true);
    }
  };

  const handleSeek = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    audio.currentTime = ratio * audio.duration;
    setPlaybackProgress(ratio);
    setCurrentTimeSec(audio.currentTime);
  };

  const handleRunAnalysis = async () => {
    if (!selectedBlob || !metrics) {
      setErrorMessage('Please upload a recording, record via microphone, or select a sample first.');
      return;
    }
    setErrorMessage(null);
    setIsAnalyzing(true);

    try {
      const audioBase64 = await blobToBase64(selectedBlob);
      const response = await fetch(apiUrl('/api/analyze-voice'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType,
          fileName,
          fileSizeBytes,
          acousticMetrics: metrics,
          contextFlags,
          preferDemoMode,
          sampleHintId,
        }),
      });

      const payload = await parseJsonResponse<{
        analysisMode?: 'ai' | 'demo';
        modelUsed?: string;
        riskCategory?: RiskCategory;
        indicativeScore?: number;
        uncertaintyMargin?: number;
        confidenceLabel?: string;
        transcript?: string;
        detectedCharacteristics?: string[];
        warningSigns?: string[];
        simpleExplanation?: string;
        limitationsNote?: string;
        recommendedActions?: string[];
      }>(response);

      const result: AnalysisResult = {
        id: `vs-${Date.now()}`,
        fileName,
        fileSizeBytes,
        mimeType,
        analyzedAt: new Date().toISOString(),
        waveformPeaks,
        acousticMetrics: metrics,
        contextFlags,
        analysisMode: payload.analysisMode === 'ai' ? 'ai' : 'demo',
        modelUsed: payload.modelUsed || 'VoiceShield Analyzer',
        riskCategory:
          payload.riskCategory === RiskCategory.High
            ? RiskCategory.High
            : payload.riskCategory === RiskCategory.Medium
            ? RiskCategory.Medium
            : RiskCategory.Low,
        indicativeScore: payload.indicativeScore ?? 50,
        uncertaintyMargin: payload.uncertaintyMargin ?? 15,
        confidenceLabel: payload.confidenceLabel || 'Probabilistic estimate',
        transcript: payload.transcript || '',
        detectedCharacteristics: payload.detectedCharacteristics || [],
        warningSigns: payload.warningSigns || [],
        simpleExplanation: payload.simpleExplanation || '',
        limitationsNote: payload.limitationsNote || '',
        recommendedActions: payload.recommendedActions || [],
      };

      onAnalysisComplete(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to complete voice analysis.';
      setErrorMessage(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode transparency notice */}
      <div className="glass-surface rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            Upload or Record Suspicious Voice Audio
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {aiConfigured && !preferDemoMode
              ? 'Live Gemini AI multimodal analysis is active. Audio is analyzed server-side alongside Web Audio telemetry.'
              : 'Demo Analysis Mode is active. Real Web Audio signal telemetry is combined with transparent heuristic rules (not a live neural classifier).'}
          </p>
        </div>
        <span className="text-xs font-mono text-blue-300 whitespace-nowrap shrink-0">
          {aiConfigured && !preferDemoMode ? 'Mode: Live Gemini AI' : 'Mode: Demo Analysis'}
        </span>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/35 px-4 py-3 flex items-start gap-3 text-sm text-red-200"
        >
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Recorder */}
        <div className="lg:col-span-7 space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`glass-surface rounded-xl p-6 sm:p-8 text-center transition-colors border ${
              isDragging
                ? 'border-blue-400 bg-blue-950/25'
                : 'border-dashed border-slate-700 hover:border-slate-500'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.wav,.m4a,.ogg,.webm,audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileSelection(file);
              }}
            />
            <div className="mx-auto w-12 h-12 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-4">
              <UploadCloud className="w-6 h-6" />
            </div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Drag &amp; drop MP3, WAV, or M4A audio here
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 mb-5">
              Maximum file size 18 MB · Decoded locally via Web Audio API before inspection
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap"
              >
                Choose Audio File
              </button>

              {!isRecording ? (
                <button
                  type="button"
                  onClick={() => void handleStartRecording()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap"
                >
                  <Mic className="w-4 h-4 text-violet-400" />
                  <span>Record Microphone</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-red-600 hover:bg-red-500 text-white transition-colors whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop Recording ({recordingSeconds}s)</span>
                </button>
              )}
            </div>

            {isRecording && (
              <div className="mt-5 space-y-2">
                <canvas
                  ref={liveCanvasRef}
                  width={480}
                  height={56}
                  className="w-full h-14 rounded-lg bg-[#050814] border border-slate-800"
                />
                <p className="text-xs text-slate-400">
                  Recording live microphone input... Click Stop Recording when finished.
                </p>
              </div>
            )}

            {decodeProgress > 0 && decodeProgress < 100 && (
              <div className="mt-5 max-w-sm mx-auto space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${decodeProgress}%` }}
                    className="h-full bg-blue-500 transition-all duration-200"
                  />
                </div>
                <p className="text-xs text-slate-400">{statusMessage}</p>
              </div>
            )}
          </div>

          {/* Loaded audio preview */}
          {selectedBlob && metrics && audioUrl && (
            <div className="glass-elevated rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FileAudio className="w-5 h-5 text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100 truncate">{fileName}</p>
                    <p className="text-xs text-slate-400 font-mono tabular-nums">
                      {metrics.durationSec.toFixed(2)}s · {(fileSizeBytes / 1024).toFixed(0)} KB ·{' '}
                      {metrics.sampleRate} Hz
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={togglePlay}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>
                    {isPlaying ? 'Pause' : 'Play'} ({currentTimeSec.toFixed(1)}s)
                  </span>
                </button>
              </div>

              <audio
                ref={audioRef}
                src={audioUrl}
                onTimeUpdate={(e) => {
                  const el = e.currentTarget;
                  if (el.duration > 0) {
                    setCurrentTimeSec(el.currentTime);
                    setPlaybackProgress(el.currentTime / el.duration);
                  }
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  setPlaybackProgress(0);
                  setCurrentTimeSec(0);
                }}
              />

              <WaveformVisualizer
                peaks={waveformPeaks}
                progress={playbackProgress}
                isPlaying={isPlaying}
                onSeek={handleSeek}
              />

              {/* Context Flag Checkboxes */}
              <div className="pt-2 space-y-3 border-t border-slate-800/80">
                <p className="text-xs font-medium text-slate-300">
                  Call Context &amp; Behavioral Signals (helps trigger Security Alerts)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#050814]/70 border border-slate-800/80 cursor-pointer hover:border-slate-700">
                    <input
                      type="checkbox"
                      checked={contextFlags.urgentMoneyRequest}
                      onChange={(e) =>
                        setContextFlags((prev) => ({ ...prev, urgentMoneyRequest: e.target.checked }))
                      }
                      className="rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="text-slate-200">Requests urgent money transfer</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#050814]/70 border border-slate-800/80 cursor-pointer hover:border-slate-700">
                    <input
                      type="checkbox"
                      checked={contextFlags.asksForOtpOrCredentials}
                      onChange={(e) =>
                        setContextFlags((prev) => ({
                          ...prev,
                          asksForOtpOrCredentials: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="text-slate-200">Asks for OTP or bank credentials</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#050814]/70 border border-slate-800/80 cursor-pointer hover:border-slate-700">
                    <input
                      type="checkbox"
                      checked={contextFlags.createsPanicOrSecrecy}
                      onChange={(e) =>
                        setContextFlags((prev) => ({
                          ...prev,
                          createsPanicOrSecrecy: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="text-slate-200">Creates panic or demands secrecy</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#050814]/70 border border-slate-800/80 cursor-pointer hover:border-slate-700">
                    <input
                      type="checkbox"
                      checked={contextFlags.unverifiedCallerIdentity}
                      onChange={(e) =>
                        setContextFlags((prev) => ({
                          ...prev,
                          unverifiedCallerIdentity: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="text-slate-200">Identity not independently verified</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  Results are probabilistic indicators—never definitive proof.
                </p>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => void handleRunAnalysis()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 text-white transition-all whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isAnalyzing ? 'Analyzing Recording...' : 'Run Voice Risk Analysis'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sample Audio Demonstrations */}
        <div className="lg:col-span-5 glass-surface rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-blue-400">
              <Volume2 className="w-4 h-4" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                Sample Audio Demonstrations
              </h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Test how VoiceShield handles synthetic scam patterns, noisy phone compression
              (false-positive awareness), and natural voice baselines.
            </p>
          </div>

          <div className="divide-y divide-slate-800/80">
            {SAMPLE_SCENARIOS.map((sample) => (
              <div key={sample.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-100">{sample.title}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{sample.subtitle}</p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
                    {sample.durationSec.toFixed(1)}s
                  </span>
                </div>
                <p className="text-xs text-slate-300 italic leading-relaxed">
                  “{sample.script}”
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleLoadSample(sample, false)}
                    className="px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap"
                  >
                    Load Acoustic Sample
                  </button>
                  {aiConfigured && !preferDemoMode && (
                    <button
                      type="button"
                      disabled={isGeneratingSampleTts === sample.id}
                      onClick={() => void handleLoadSample(sample, true)}
                      className="px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 transition-colors whitespace-nowrap disabled:opacity-50"
                    >
                      {isGeneratingSampleTts === sample.id
                        ? 'Generating Speech...'
                        : 'Generate Spoken AI Clip'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
