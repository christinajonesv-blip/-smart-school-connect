import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
  Alert,
  CircularProgress,
} from "@mui/material";
import api from "../services/api";
import { formatRelativeDate } from "../utils/dateUtils";

const ACCEPT_TYPES =
  "image/*,.pdf,.doc,.docx,.txt,.rtf,.ppt,.pptx,.xls,.xlsx,.csv,.zip";

const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getFileKind = (mimeType = "", name = "") => {
  const lowerMime = mimeType.toLowerCase();
  const lowerName = name.toLowerCase();
  if (lowerMime.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp)$/.test(lowerName)) {
    return "IMAGE";
  }
  if (lowerMime === "application/pdf" || lowerName.endsWith(".pdf")) {
    return "PDF";
  }
  if (lowerMime.startsWith("text/") || /\.(txt|csv)$/.test(lowerName)) {
    return "TEXT";
  }
  return "FILE";
};

function SubmissionSection({
  homeworkId,
  submissions = [],
  canUpload = false,
  canDelete = false,
  showStudentName = false,
  onSubmitted,
  onError,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Modal viewer state for viewing uploaded files
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerData, setViewerData] = useState({
    title: "",
    kind: "",
    blobUrl: "",
    textContent: "",
    submissionId: "",
  });

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  useEffect(() => {
    return () => {
      if (viewerData.blobUrl) URL.revokeObjectURL(viewerData.blobUrl);
    };
  }, [viewerData.blobUrl]);

  const handleFilePick = (e) => {
    setUploadError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setUploadError("File exceeds 10 MB limit.");
      return;
    }

    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setSelectedFile(file);

    if (file.type?.startsWith("image/")) {
      setLocalPreviewUrl(URL.createObjectURL(file));
    } else {
      setLocalPreviewUrl("");
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadError("");

    if (!selectedFile) {
      setUploadError("Please choose a photo, PDF, or file to submit.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    if (note.trim()) {
      formData.append("note", note.trim());
    }

    setUploading(true);
    try {
      const res = await api.post(`/homework/${homeworkId}/submit`, formData);
      setSelectedFile(null);
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl("");
      setNote("");
      if (onSubmitted) {
        onSubmitted(res.data?.message || "Work submitted to teacher!");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to upload homework file.";
      setUploadError(msg);
      if (onError) onError(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveSubmission = async (submissionId) => {
    try {
      await api.delete(`/homework/${homeworkId}/submissions/${submissionId}`);
      if (onSubmitted) {
        onSubmitted("Submission removed.");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to remove submission.";
      if (onError) onError(msg);
    }
  };

  const handleViewFile = async (sub) => {
    setViewerOpen(true);
    setViewerLoading(true);
    if (viewerData.blobUrl) URL.revokeObjectURL(viewerData.blobUrl);

    try {
      const res = await api.get(
        `/homework/${homeworkId}/submissions/${sub._id}/file`,
        { responseType: "blob" }
      );
      const kind = getFileKind(sub.mimeType || res.data.type, sub.originalName);
      const blobUrl = URL.createObjectURL(res.data);

      let textContent = "";
      if (kind === "TEXT") {
        textContent = await res.data.text();
      }

      setViewerData({
        title: sub.originalName,
        kind,
        blobUrl,
        textContent,
        submissionId: sub._id,
      });
    } catch (err) {
      setViewerOpen(false);
      const msg = err.response?.data?.message || "Unable to open submitted file.";
      if (onError) onError(msg);
    } finally {
      setViewerLoading(false);
    }
  };

  const handleDownloadFile = async (sub) => {
    try {
      const res = await api.get(
        `/homework/${homeworkId}/submissions/${sub._id}/file?download=1`,
        { responseType: "blob" }
      );
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = sub.originalName || "homework-submission";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      const msg = err.response?.data?.message || "Unable to download file.";
      if (onError) onError(msg);
    }
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Divider sx={{ mb: 1.5 }} />

      {canUpload && (
        <Box
          component="form"
          onSubmit={handleUploadSubmit}
          sx={{
            p: 1.75,
            mb: 1.5,
            borderRadius: 2,
            backgroundColor: "#FAF5F0",
            border: "1px dashed #B9A16B",
          }}
        >
          <Typography variant="subtitle2" fontWeight="bold" color="#40213A" gutterBottom>
            Submit Work to Teacher (Photo, PDF, or Document)
          </Typography>

          {uploadError && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {uploadError}
            </Alert>
          )}

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Button
              component="label"
              variant="outlined"
              size="small"
              sx={{
                color: "#40213A",
                borderColor: "#40213A",
                backgroundColor: "#FFFFFF",
              }}
            >
              Choose File / Photo
              <input
                type="file"
                hidden
                accept={ACCEPT_TYPES}
                onChange={handleFilePick}
              />
            </Button>

            {selectedFile && (
              <Chip
                size="small"
                label={`${selectedFile.name} (${formatBytes(selectedFile.size)})`}
                onDelete={() => {
                  setSelectedFile(null);
                  if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
                  setLocalPreviewUrl("");
                }}
              />
            )}
          </Stack>

          {localPreviewUrl && (
            <Box sx={{ mt: 1.5 }}>
              <Box
                component="img"
                src={localPreviewUrl}
                alt="Selected homework preview"
                sx={{
                  maxHeight: 140,
                  maxWidth: "100%",
                  borderRadius: 1.5,
                  border: "1px solid #D6BD83",
                  objectFit: "contain",
                }}
              />
            </Box>
          )}

          <TextField
            fullWidth
            size="small"
            placeholder="Add a note for your teacher (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            sx={{ mt: 1.5, backgroundColor: "#FFFFFF" }}
          />

          <Button
            type="submit"
            variant="contained"
            size="small"
            disabled={uploading || !selectedFile}
            sx={{
              mt: 1.5,
              backgroundColor: "#70445D",
              "&:hover": { backgroundColor: "#40213A" },
            }}
          >
            {uploading ? "Uploading..." : "Upload & Submit Work"}
          </Button>
        </Box>
      )}

      {/* Existing submitted files list */}
      <Typography variant="subtitle2" fontWeight="bold" color="#40213A" gutterBottom>
        Submitted Files ({submissions.length})
      </Typography>

      {submissions.length === 0 ? (
        <Typography variant="caption" color="text.secondary">
          No files submitted yet.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {submissions.map((sub) => {
            const kind = getFileKind(sub.mimeType, sub.originalName);
            return (
              <Paper
                key={sub._id}
                variant="outlined"
                sx={{
                  p: 1.25,
                  borderRadius: 2,
                  borderColor: "#E2D5C1",
                  backgroundColor: "#FFFFFF",
                }}
              >
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  gap={1}
                  flexWrap="wrap"
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Chip
                        size="small"
                        label={kind}
                        sx={{
                          fontSize: "0.7rem",
                          height: 20,
                          backgroundColor: kind === "IMAGE" ? "#EAF6EE" : "#EEF2FB",
                          color: kind === "IMAGE" ? "#1F5130" : "#2D4EA3",
                          fontWeight: 700,
                        }}
                      />
                      <Typography variant="body2" fontWeight="bold" noWrap>
                        {sub.originalName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        ({formatBytes(sub.fileSize)})
                      </Typography>
                    </Stack>

                    {showStudentName && sub.student?.name && (
                      <Typography variant="caption" color="#70445D" display="block">
                        Student: {sub.student.name}
                        {sub.student.grade ? ` (${sub.student.grade})` : ""} •{" "}
                        {formatRelativeDate(sub.submittedAt)}
                      </Typography>
                    )}

                    {!showStudentName && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Submitted {formatRelativeDate(sub.submittedAt)}
                      </Typography>
                    )}

                    {sub.note && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Note: &ldquo;{sub.note}&rdquo;
                      </Typography>
                    )}
                  </Box>

                  <Stack direction="row" spacing={0.75}>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleViewFile(sub)}
                      sx={{ color: "#40213A", borderColor: "#D6BD83" }}
                    >
                      View
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleDownloadFile(sub)}
                      sx={{ color: "#70445D", borderColor: "#D6BD83" }}
                    >
                      Download
                    </Button>
                    {canDelete && (
                      <Button
                        size="small"
                        color="error"
                        onClick={() => handleRemoveSubmission(sub._id)}
                      >
                        Remove
                      </Button>
                    )}
                  </Stack>
                </Box>
              </Paper>
            );
          })}
        </Stack>
      )}

      {/* Preview Modal */}
      <Dialog
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ color: "#40213A", fontWeight: "bold" }}>
          {viewerData.title || "Submitted File"}
        </DialogTitle>
        <DialogContent dividers>
          {viewerLoading ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress sx={{ color: "#40213A" }} />
            </Box>
          ) : viewerData.kind === "IMAGE" ? (
            <Box textAlign="center">
              <Box
                component="img"
                src={viewerData.blobUrl}
                alt={viewerData.title}
                sx={{ maxWidth: "100%", maxHeight: "70vh", borderRadius: 2 }}
              />
            </Box>
          ) : viewerData.kind === "PDF" ? (
            <Box
              component="iframe"
              src={viewerData.blobUrl}
              title={viewerData.title}
              sx={{ width: "100%", height: "70vh", border: "none" }}
            />
          ) : viewerData.kind === "TEXT" ? (
            <Box
              component="pre"
              sx={{
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                p: 2,
                backgroundColor: "#FAF5F0",
                borderRadius: 2,
              }}
            >
              {viewerData.textContent}
            </Box>
          ) : (
            <Typography>
              Inline preview is not available for this file format. Click Download below to open it on your device.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewerOpen(false)}>Close</Button>
          {viewerData.blobUrl && (
            <Button
              variant="contained"
              sx={{ backgroundColor: "#40213A" }}
              onClick={() => {
                const link = document.createElement("a");
                link.href = viewerData.blobUrl;
                link.download = viewerData.title || "submission";
                link.click();
              }}
            >
              Download
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default SubmissionSection;
