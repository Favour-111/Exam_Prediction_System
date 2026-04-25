import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDropzone } from "react-dropzone";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpTrayIcon,
  DocumentIcon,
  XMarkIcon,
  CheckCircleIcon,
  CloudArrowUpIcon,
  PhotoIcon,
  CalendarDaysIcon,
  SparklesIcon,
  PencilSquareIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@heroicons/react/24/outline";
import useStore from "../store/useStore";
import toast from "react-hot-toast";

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from(
  { length: Math.max(CURRENT_YEAR - 1999, 1) },
  (_, index) => CURRENT_YEAR - index,
);

// ─── Step indicator ───────────────────────────────────────────────────────────
const STEPS = [
  { id: 1, label: "Upload files" },
  { id: 2, label: "Review & edit text" },
  { id: 3, label: "Add notes & generate" },
];

const StepBar = ({ current }) => (
  <div className="flex items-center gap-0 mb-8">
    {STEPS.map((s, i) => (
      <div key={s.id} className="flex items-center flex-1">
        <div className="flex flex-col items-center flex-1">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
              current === s.id
                ? "bg-accent border-accent text-white"
                : current > s.id
                  ? "bg-green-500 border-green-500 text-white"
                  : "bg-white border-gray-200 text-gray-400"
            }`}
          >
            {current > s.id ? "✓" : s.id}
          </div>
          <p
            className={`text-xs mt-1 font-medium text-center leading-tight ${
              current === s.id
                ? "text-accent"
                : current > s.id
                  ? "text-green-600"
                  : "text-gray-400"
            }`}
          >
            {s.label}
          </p>
        </div>
        {i < STEPS.length - 1 && (
          <div
            className={`h-0.5 flex-1 mb-5 transition-all ${current > s.id ? "bg-green-400" : "bg-gray-100"}`}
          />
        )}
      </div>
    ))}
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────
const Upload = () => {
  const {
    courses,
    selectedCourse,
    setSelectedCourse,
    fetchCourses,
    extractFileText,
    generateFromText,
    user,
  } = useStore();

  const navigate = useNavigate();
  const canUpload = user?.role === "admin" || user?.role === "lecturer";

  // Step 1: files queued for extraction
  const [queuedFiles, setQueuedFiles] = useState([]);
  // Step 2: extracted papers — [{ id, fileName, year, text, collapsed }]
  const [papers, setPapers] = useState([]);
  // Step 3 state
  const [lecturerNotes, setLecturerNotes] = useState("");
  const [noteFile, setNoteFile] = useState(null);

  const [step, setStep] = useState(1);
  const [extracting, setExtracting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [extractProgress, setExtractProgress] = useState({ done: 0, total: 0 });

  useEffect(() => {
    fetchCourses().catch(() => null);
  }, [fetchCourses]);

  // ── Step 1: drop zone ──────────────────────────────────────────────────────
  const onDrop = useCallback((accepted) => {
    setQueuedFiles((prev) => [
      ...prev,
      ...accepted.map((file) => {
        const match = file.name.match(/(19\d{2}|20\d{2})/);
        return {
          id: `${file.name}-${file.size}-${file.lastModified}`,
          file,
          year: match ? parseInt(match[1], 10) : CURRENT_YEAR,
          detectedYear: match ? parseInt(match[1], 10) : null,
        };
      }),
    ]);
  }, []);

  const onDropRejected = useCallback((rejections) => {
    rejections.forEach(({ errors }) =>
      errors.forEach((e) => toast.error(e.message)),
    );
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: {
      "application/pdf": [".pdf"],
      "text/plain": [".txt"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
    maxSize: 10 * 1024 * 1024,
    disabled: !canUpload,
  });

  const removeQueued = (id) =>
    setQueuedFiles((prev) => prev.filter((f) => f.id !== id));
  const updateQueuedYear = (id, year) =>
    setQueuedFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, year } : f)),
    );

  // ── Extract all files → move to Step 2 ────────────────────────────────────
  const handleExtract = async () => {
    if (!selectedCourse) {
      toast.error("Select a course first");
      return;
    }
    if (queuedFiles.length === 0) {
      toast.error("Add at least one file");
      return;
    }

    setExtracting(true);
    setExtractProgress({ done: 0, total: queuedFiles.length });

    const extracted = [];
    for (const qf of queuedFiles) {
      const fd = new FormData();
      fd.append("file", qf.file);
      try {
        const result = await extractFileText(fd);
        extracted.push({
          id: qf.id,
          fileName: qf.file.name,
          year: qf.year,
          text: result.data?.text || "",
          collapsed: false,
        });
        toast.success(`Extracted: ${qf.file.name}`);
      } catch (err) {
        const msg = err.response?.data?.message || "Extraction failed";
        toast.error(`${qf.file.name}: ${msg}`);
        extracted.push({
          id: qf.id,
          fileName: qf.file.name,
          year: qf.year,
          text: "",
          extractError: msg,
          collapsed: false,
        });
      }
      setExtractProgress((p) => ({ ...p, done: p.done + 1 }));
    }

    setExtracting(false);
    const good = extracted.filter((p) => p.text && p.text.trim().length > 0);
    if (good.length === 0) {
      toast.error("No text could be extracted from any file.");
      return;
    }
    setPapers(good);
    setStep(2);
  };

  // ── Step 2 helpers ─────────────────────────────────────────────────────────
  const updatePaper = (id, field, value) =>
    setPapers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
    );

  const removePaper = (id) =>
    setPapers((prev) => prev.filter((p) => p.id !== id));

  const toggleCollapse = (id) =>
    setPapers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, collapsed: !p.collapsed } : p)),
    );

  // ── Step 3: generate ───────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!selectedCourse) {
      toast.error("Select a course first");
      return;
    }
    const validPapers = papers.filter(
      (p) => p.text && p.text.trim().length > 10,
    );
    if (validPapers.length === 0) {
      toast.error("All paper texts are empty. Go back and fix them.");
      return;
    }

    setGenerating(true);
    try {
      let combinedNotes = lecturerNotes.trim();
      if (noteFile) {
        const fd = new FormData();
        fd.append("file", noteFile);
        try {
          const noteResult = await extractFileText(fd);
          if (noteResult.data?.text) {
            combinedNotes = [combinedNotes, noteResult.data.text]
              .filter(Boolean)
              .join("\n\n");
          }
        } catch (_) {}
      }

      await generateFromText(
        selectedCourse,
        validPapers.map((p) => ({ year: String(p.year), text: p.text })),
        combinedNotes,
      );

      toast.success("Predictions generated! Redirecting…");
      navigate("/predictions");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to generate predictions",
      );
    }
    setGenerating(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: { opacity: 1, y: 0 },
  };

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6 max-w-4xl mx-auto"
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <h2 className="text-2xl font-bold text-primary-dark flex items-center gap-2">
          <ArrowUpTrayIcon className="w-7 h-7 text-accent" />
          Upload & Predict
        </h2>
        <p className="text-gray-500 mt-1">
          Upload past question papers (PDF, image, or text). The AI extracts the
          text, you review and edit it, then it compares all years and generates
          predicted questions with probability percentages.
        </p>
      </motion.div>

      {!canUpload && (
        <motion.div
          variants={itemVariants}
          className="card bg-yellow-50 border-l-4 border-yellow-400"
        >
          <p className="text-yellow-800">
            Only administrators and lecturers can upload and generate
            predictions.
          </p>
        </motion.div>
      )}

      {canUpload && (
        <>
          <motion.div variants={itemVariants}>
            <StepBar current={step} />
          </motion.div>

          {/* ══ STEP 1 ══════════════════════════════════════════════════════════ */}
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                className="space-y-5"
              >
                {/* Course selector */}
                <div className="card">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Course <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedCourse || ""}
                    onChange={(e) => setSelectedCourse(e.target.value || null)}
                    className="input-field"
                  >
                    <option value="">Select a course</option>
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.code} – {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Drop zone */}
                <div className="card">
                  <h3 className="text-base font-semibold text-primary-dark mb-3">
                    Add past question papers
                  </h3>
                  <div
                    {...getRootProps()}
                    className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
                      isDragActive
                        ? "border-accent bg-accent/5"
                        : "border-gray-200 hover:border-accent/50 hover:bg-gray-50"
                    }`}
                  >
                    <input {...getInputProps()} />
                    <CloudArrowUpIcon
                      className={`w-14 h-14 mx-auto mb-3 ${isDragActive ? "text-accent" : "text-gray-300"}`}
                    />
                    {isDragActive ? (
                      <p className="text-accent font-medium">
                        Drop files here…
                      </p>
                    ) : (
                      <>
                        <p className="text-gray-600 font-medium">
                          Drag & drop files here
                        </p>
                        <p className="text-gray-400 text-sm mt-1">
                          or click to browse
                        </p>
                      </>
                    )}
                    <p className="text-xs text-gray-400 mt-3">
                      PDF, TXT, JPG, PNG, JPEG, WEBP — max 10 MB each
                    </p>
                  </div>

                  {/* Queued file cards */}
                  {queuedFiles.length > 0 && (
                    <div className="mt-5 space-y-3">
                      <p className="text-sm font-medium text-gray-700">
                        {queuedFiles.length} file
                        {queuedFiles.length > 1 ? "s" : ""} selected
                      </p>
                      {queuedFiles.map((qf) => {
                        const isImage = qf.file.type.startsWith("image/");
                        return (
                          <div
                            key={qf.id}
                            className="flex items-start gap-3 rounded-xl border border-gray-100 p-4"
                          >
                            {isImage ? (
                              <PhotoIcon className="w-7 h-7 text-purple-400 shrink-0 mt-0.5" />
                            ) : (
                              <DocumentIcon className="w-7 h-7 text-accent shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-800 truncate">
                                {qf.file.name}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {(qf.file.size / 1024).toFixed(1)} KB
                                {isImage && " · OCR will extract text"}
                              </p>
                              {qf.detectedYear && (
                                <p className="text-xs text-accent mt-1 flex items-center gap-1">
                                  <CalendarDaysIcon className="w-3.5 h-3.5" />
                                  Year detected from filename: {qf.detectedYear}
                                </p>
                              )}
                              <div className="mt-2">
                                <label className="text-xs text-gray-500 mb-1 block">
                                  Exam year for this paper
                                </label>
                                <select
                                  value={qf.year}
                                  onChange={(e) =>
                                    updateQueuedYear(
                                      qf.id,
                                      parseInt(e.target.value, 10),
                                    )
                                  }
                                  className="input-field py-1.5 text-sm"
                                >
                                  {YEAR_OPTIONS.map((y) => (
                                    <option key={y} value={y}>
                                      {y}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                            <button
                              onClick={() => removeQueued(qf.id)}
                              className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                              <XMarkIcon className="w-5 h-5 text-gray-400" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Extraction progress */}
                {extracting && (
                  <div className="card">
                    <p className="text-sm text-gray-600 mb-2">
                      Extracting text… {extractProgress.done} /{" "}
                      {extractProgress.total}
                    </p>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        animate={{
                          width: `${Math.round((extractProgress.done / Math.max(extractProgress.total, 1)) * 100)}%`,
                        }}
                        className="h-full bg-gradient-to-r from-accent to-secondary-dark rounded-full"
                      />
                    </div>
                  </div>
                )}

                <button
                  onClick={handleExtract}
                  disabled={
                    extracting || queuedFiles.length === 0 || !selectedCourse
                  }
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  {extracting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <SparklesIcon className="w-5 h-5" />
                      Extract Text from Files
                      <ArrowRightIcon className="w-4 h-4" />
                    </>
                  )}
                </button>
              </motion.div>
            )}

            {/* ══ STEP 2 ══════════════════════════════════════════════════════════ */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                className="space-y-4"
              >
                <div className="card bg-blue-50 border-l-4 border-blue-400">
                  <div className="flex items-start gap-2">
                    <PencilSquareIcon className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-sm text-blue-700 leading-6">
                      The text below was extracted from your files. Review it
                      carefully — fix any OCR errors, remove irrelevant lines,
                      or add missing questions. The AI will read exactly what
                      you see here.
                    </p>
                  </div>
                </div>

                {papers.map((paper) => (
                  <div key={paper.id} className="card border border-gray-100">
                    {/* Card header */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <DocumentIcon className="w-5 h-5 text-accent shrink-0" />
                        <span className="text-sm font-semibold text-primary-dark truncate">
                          {paper.fileName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={paper.year}
                          onChange={(e) =>
                            updatePaper(
                              paper.id,
                              "year",
                              parseInt(e.target.value, 10),
                            )
                          }
                          className="input-field py-1 text-sm w-28"
                        >
                          {YEAR_OPTIONS.map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => toggleCollapse(paper.id)}
                          className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                          title={paper.collapsed ? "Expand" : "Collapse"}
                        >
                          {paper.collapsed ? (
                            <ChevronDownIcon className="w-4 h-4 text-gray-500" />
                          ) : (
                            <ChevronUpIcon className="w-4 h-4 text-gray-500" />
                          )}
                        </button>
                        <button
                          onClick={() => removePaper(paper.id)}
                          className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove this paper"
                        >
                          <XMarkIcon className="w-4 h-4 text-red-400" />
                        </button>
                      </div>
                    </div>

                    {/* Editable text area */}
                    {!paper.collapsed && (
                      <>
                        <textarea
                          value={paper.text}
                          onChange={(e) =>
                            updatePaper(paper.id, "text", e.target.value)
                          }
                          rows={12}
                          placeholder="Extracted text will appear here. You can edit it before submitting."
                          className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800 leading-6 resize-y focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-colors font-mono"
                        />
                        <p className="text-xs text-gray-400 mt-1 text-right">
                          {paper.text.trim().length} characters
                        </p>
                      </>
                    )}
                    {paper.collapsed && (
                      <p className="text-xs text-gray-400 italic">
                        {paper.text.trim().length > 0
                          ? `${paper.text.trim().length} characters — click ↑ to expand and edit`
                          : "No text — click ↑ to add text manually"}
                      </p>
                    )}
                  </div>
                ))}

                {papers.length === 0 && (
                  <div className="card bg-gray-50 text-center text-sm text-gray-500 py-8">
                    No papers left. Go back and re-upload files.
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={() => setStep(1)}
                    className="btn-secondary flex items-center gap-2"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    disabled={
                      papers.length === 0 || papers.every((p) => !p.text.trim())
                    }
                    className="btn-primary flex-1 flex items-center justify-center gap-2"
                  >
                    Continue to Generate
                    <ArrowRightIcon className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ══ STEP 3 ══════════════════════════════════════════════════════════ */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                className="space-y-5"
              >
                {/* Summary of papers */}
                <div className="card">
                  <h3 className="text-base font-semibold text-primary-dark mb-3">
                    Papers ready for analysis
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {papers.map((p) => (
                      <span
                        key={p.id}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium"
                      >
                        <CalendarDaysIcon className="w-3.5 h-3.5" />
                        {p.year} — {p.fileName}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Lecturer notes */}
                <div className="card">
                  <h3 className="text-base font-semibold text-primary-dark mb-1">
                    Lecturer Notes{" "}
                    <span className="text-gray-400 font-normal text-sm">
                      (optional but recommended)
                    </span>
                  </h3>
                  <p className="text-xs text-gray-500 mb-3 leading-5">
                    Topics mentioned in the notes get a probability boost. You
                    can type or paste the notes below, or upload a file and the
                    text will be extracted automatically.
                  </p>

                  <textarea
                    value={lecturerNotes}
                    onChange={(e) => setLecturerNotes(e.target.value)}
                    rows={5}
                    placeholder="Paste or type the lecturer's notes here…"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800 leading-6 resize-y focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-colors"
                  />

                  <div className="mt-3">
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Or upload a notes file (PDF / image / text)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.txt,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => setNoteFile(e.target.files?.[0] || null)}
                      className="input-field text-sm"
                    />
                    {noteFile && (
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <CheckCircleIcon className="w-4 h-4 text-green-500" />
                        {noteFile.name}
                      </p>
                    )}
                  </div>
                </div>

                {/* What happens next */}
                <div className="card bg-accent/5 border border-accent/20">
                  <h3 className="text-sm font-semibold text-primary-dark mb-2 flex items-center gap-2">
                    <SparklesIcon className="w-4 h-4 text-accent" />
                    What happens when you click Generate
                  </h3>
                  <ul className="text-xs text-gray-600 space-y-1.5 list-disc list-inside leading-5">
                    <li>
                      The AI reads through all {papers.length} paper
                      {papers.length > 1 ? "s" : ""} (
                      {papers.map((p) => p.year).join(", ")}) question by
                      question
                    </li>
                    <li>
                      It identifies topics and questions that repeat across
                      multiple years
                    </li>
                    <li>Lecturer note topics get an extra probability boost</li>
                    <li>
                      It generates{" "}
                      <strong className="text-accent">
                        15–25 predicted questions
                      </strong>
                      , each with a percentage showing how likely it is to
                      appear
                    </li>
                    <li>Results are saved and shown on the Predictions page</li>
                  </ul>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setStep(2)}
                    className="btn-secondary flex items-center gap-2"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={handleGenerate}
                    disabled={generating}
                    className="btn-primary flex-1 flex items-center justify-center gap-2 text-base"
                  >
                    {generating ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        AI is analysing {papers.length} year
                        {papers.length > 1 ? "s" : ""}…
                      </>
                    ) : (
                      <>
                        <SparklesIcon className="w-5 h-5" />
                        Generate Predicted Questions
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.div>
  );
};

export default Upload;
