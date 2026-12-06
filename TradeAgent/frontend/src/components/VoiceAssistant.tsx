import MicRoundedIcon from "@mui/icons-material/MicRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useRef, useState } from "react";

import { aiClient, getErrorMessage } from "../api/client";

interface VoiceTranscriptionResponse {
  transcript: string;
  detected_language_code: string;
  detected_language_name: string;
  secondary_languages: string[];
}

interface VoiceAssistantProps {
  outputLanguage: string;
  value: string;
  onChange: (value: string) => void;
  onSubmitText: () => void;
}

const INPUT_LANGUAGES = [
  { code: "auto", label: "Automatic detection" },
  { code: "ta", label: "Tamil" },
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "kn", label: "Kannada" },
  { code: "ml", label: "Malayalam" },
  { code: "te", label: "Telugu" },
];

const SPEECH_LOCALES: Record<string, string> = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  te: "te-IN",
};

function extensionForMimeType(mimeType: string) {
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("wav")) return "wav";
  if (mimeType.includes("mpeg")) return "mp3";
  return "webm";
}

export default function VoiceAssistant({
  outputLanguage,
  value,
  onChange,
  onSubmitText,
}: VoiceAssistantProps) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const lastRecordingRef = useRef<Blob | null>(null);
  const [languageHint, setLanguageHint] = useState("auto");
  const [detection, setDetection] = useState<{
    code: string;
    name: string;
    secondaryLanguages: string[];
  } | null>(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      lastRecordingRef.current = null;
    },
    []
  );

  const transcribe = async (blob: Blob, hint: string) => {
    setTranscribing(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("audio", blob, `voice.${extensionForMimeType(blob.type)}`);
      formData.append("language_hint", hint);

      const response = await aiClient.post<VoiceTranscriptionResponse>(
        "/api/voice/transcribe",
        formData
      );
      onChange(response.data.transcript);
      setDetection({
        code: response.data.detected_language_code,
        name: response.data.detected_language_name,
        secondaryLanguages: response.data.secondary_languages,
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setTranscribing(false);
    }
  };

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(
        window.isSecureContext
          ? "Audio recording is unavailable in this browser. You can enter the instruction below."
          : "Microphone access requires HTTPS or localhost. You can enter the instruction below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        recorder.onstop = null;
        setRecording(false);
        setError("Audio recording failed. Please try again or enter the instruction manually.");
        if (recorder.state !== "inactive") recorder.stop();
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };
      recorder.onstop = () => {
        setRecording(false);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        const recordingBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (!recordingBlob.size) {
          setError("No audio was captured. Please try again.");
          return;
        }
        lastRecordingRef.current = recordingBlob;
        void transcribe(recordingBlob, languageHint);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (recordingError) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      const permissionDenied =
        recordingError instanceof DOMException &&
        (recordingError.name === "NotAllowedError" ||
          recordingError.name === "PermissionDeniedError");
      setError(
        permissionDenied
          ? "Microphone permission was denied. Allow microphone access or enter the instruction below."
          : "The microphone could not be started. Please try again or enter the instruction manually."
      );
    }
  };

  const stopRecording = () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  };

  const retranscribeWithHint = () => {
    const lastRecording = lastRecordingRef.current;
    if (lastRecording) void transcribe(lastRecording, languageHint);
  };

  const readAloud = () => {
    if (!("speechSynthesis" in window) || !value.trim()) return;
    const utterance = new SpeechSynthesisUtterance(value);
    const outputCode = outputLanguage.split("-")[0].toLowerCase();
    utterance.lang = SPEECH_LOCALES[outputCode] ?? "en-IN";
    window.speechSynthesis.speak(utterance);
  };

  return (
    <Box>
      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Stack spacing={1.5}>
        <FormControl fullWidth size="small">
          <InputLabel id="voice-language-label">Spoken language</InputLabel>
          <Select
            labelId="voice-language-label"
            value={languageHint}
            label="Spoken language"
            onChange={(event) => {
              setLanguageHint(event.target.value);
              if (lastRecordingRef.current) setDetection(null);
            }}
            disabled={recording || transcribing}
          >
            {INPUT_LANGUAGES.map((option) => (
              <MenuItem key={option.code} value={option.code}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="stretch">
          <Button
            variant={recording ? "outlined" : "contained"}
            color={recording ? "error" : "primary"}
            size="large"
            startIcon={
              transcribing ? (
                <CircularProgress size={18} color="inherit" />
              ) : recording ? (
                <StopRoundedIcon />
              ) : (
                <MicRoundedIcon />
              )
            }
            onClick={recording ? stopRecording : startRecording}
            disabled={transcribing}
            sx={{ minHeight: 48 }}
          >
            {transcribing
              ? "Transcribing..."
              : recording
                ? "Stop recording"
                : "Start voice input"}
          </Button>
          <IconButton
            onClick={readAloud}
            disabled={!value.trim()}
            aria-label="Read instruction aloud"
            sx={{ border: 1, borderColor: "divider", borderRadius: 2, minWidth: 48 }}
          >
            <VolumeUpRoundedIcon />
          </IconButton>
        </Stack>
      </Stack>

      {detection && (
        <Alert severity={detection.code === "und" ? "warning" : "info"} sx={{ mt: 1.5 }}>
          Detected language: {detection.name}
          {detection.secondaryLanguages.length > 0 &&
            ` · Mixed with ${detection.secondaryLanguages.join(", ")}`}
        </Alert>
      )}

      <TextField
        label="Review and edit transcription"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        multiline
        minRows={3}
        fullWidth
        sx={{ mt: 1.5 }}
        helperText="Check product names, quantities, measurements, and units before continuing."
      />

      {lastRecordingRef.current && languageHint !== "auto" && (
        <Button
          variant="text"
          onClick={retranscribeWithHint}
          disabled={recording || transcribing}
          sx={{ mt: 0.5, minHeight: 44 }}
        >
          Re-transcribe with {INPUT_LANGUAGES.find((item) => item.code === languageHint)?.label}
        </Button>
      )}

      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
        Audio is sent to the configured AI transcription service for processing, not saved by this
        app. A temporary in-memory copy stays available for re-transcription until you leave this
        page. Transcription language is independent of the quotation output language.
      </Typography>

      <Button
        variant="outlined"
        onClick={onSubmitText}
        disabled={!value.trim() || recording || transcribing}
        sx={{ mt: 1.5, minHeight: 44 }}
      >
        Use this instruction
      </Button>
    </Box>
  );
}
