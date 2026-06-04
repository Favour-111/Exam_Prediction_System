import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  QuestionMarkCircleIcon,
  MagnifyingGlassIcon,
  FolderOpenIcon,
  XMarkIcon,
  ClipboardDocumentListIcon,
  SparklesIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import useStore from "../store/useStore";

const Questions = () => {
  const {
    courses,
    loading,
    fetchCourses,
    fetchPredictions,
    setSelectedCourse,
  } = useStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourseRecord, setSelectedCourseRecord] = useState(null);
  const [selectedPrediction, setSelectedPrediction] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const modalBodyRef = useRef(null);

  useEffect(() => {
    fetchCourses().catch(() => null);
  }, [fetchCourses]);

  useEffect(() => {
    if (selectedCourseRecord && modalBodyRef.current) {
      modalBodyRef.current.scrollTop = 0;
    }
  }, [selectedCourseRecord, selectedPrediction, modalLoading]);

  const filteredCourses = useMemo(() => {
    const searchValue = searchQuery.trim().toLowerCase();

    if (!searchValue) {
      return courses;
    }

    return courses.filter((course) => {
      const values = [
        course.name,
        course.code,
        course.department,
        course.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return values.includes(searchValue);
    });
  }, [courses, searchQuery]);

  const aiQuestions = (selectedPrediction?.aiGeneratedQuestions || []).map(
    (q) => ({
      text: q.question,
      probability: (q.probability || 0) / 100,
      topicName: q.topic,
      questionType: q.questionType,
      difficulty: q.difficulty,
      rationale: q.reasoning,
      sourceQuestion: q.sourceQuestion || "",
      appearedInYears: q.appearedInYears || [],
    }),
  );
  const generatedQuestions =
    aiQuestions.length > 0
      ? aiQuestions
      : selectedPrediction?.generatedQuestions || [];

  const openCourseModal = async (course) => {
    setSelectedCourseRecord(course);
    setSelectedPrediction(null);
    setModalLoading(true);
    setSelectedCourse(course._id);

    try {
      const latestPrediction = await fetchPredictions(course._id);
      setSelectedPrediction(latestPrediction);
    } catch {
      setSelectedPrediction(null);
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => {
    setSelectedCourseRecord(null);
    setSelectedPrediction(null);
    setModalLoading(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={itemVariants}>
        <h2 className="text-2xl font-bold text-primary-dark flex items-center gap-2">
          <QuestionMarkCircleIcon className="w-7 h-7 text-accent" />
          Course Questions
        </h2>
        <p className="text-gray-500 mt-1">
          Open a course to view AI-generated predicted questions derived from
          its past papers and lecturer notes
        </p>
      </motion.div>

      <motion.div variants={itemVariants} className="card">
        <div className="relative">
          <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by course code or course name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-12 w-full"
          />
        </div>
      </motion.div>

      {filteredCourses.length > 0 ? (
        <motion.div
          variants={itemVariants}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          {filteredCourses.map((course) => (
            <button
              key={course._id}
              onClick={() => openCourseModal(course)}
              className="card text-left hover:shadow-lg hover:-translate-y-1 transition-all"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-accent font-semibold">
                    Course
                  </p>
                  <h3 className="text-lg font-semibold text-primary-dark mt-1">
                    {course.code}
                  </h3>
                  <p className="text-sm text-gray-600 mt-2 leading-6 line-clamp-2">
                    {course.name}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center">
                  <FolderOpenIcon className="w-5 h-5 text-accent" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Predicted Questions</p>
                  <p className="text-xl font-bold text-primary-dark">
                    {course.aiQuestionCount || course.questionCount || 0}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Department</p>
                  <p className="text-sm font-semibold text-primary-dark mt-1 line-clamp-2">
                    {course.department || "Not set"}
                  </p>
                </div>
              </div>

              <p className="text-sm text-accent font-medium">
                Tap to open predicted questions
              </p>
            </button>
          ))}
        </motion.div>
      ) : (
        <motion.div
          variants={itemVariants}
          className="card bg-gray-50 text-sm text-gray-500"
        >
          {loading
            ? "Loading courses..."
            : "No courses were found for the current search."}
        </motion.div>
      )}

      {selectedCourseRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-4 pt-6 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-5xl p-6 h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-accent font-semibold">
                  Course Generated Questions
                </p>
                <h3 className="text-2xl font-bold text-primary-dark mt-1">
                  {selectedCourseRecord.code} - {selectedCourseRecord.name}
                </h3>
                <p className="text-sm text-gray-500 mt-1 leading-6">
                  New questions generated from past papers and lecturer notes,
                  each with a probability of appearing in the upcoming exam.
                </p>
              </div>
              <button
                onClick={closeModal}
                className="p-1 hover:bg-gray-100 rounded-lg"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div
              ref={modalBodyRef}
              className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-6"
            >
              {modalLoading ? (
                <div className="rounded-xl bg-gray-50 p-6 text-sm text-gray-500">
                  Loading generated questions for this course...
                </div>
              ) : generatedQuestions.length > 0 ? (
                <>
                  <div className="rounded-2xl border border-accent/10 bg-accent/5 p-4">
                    <div className="flex items-start gap-3">
                      <ClipboardDocumentListIcon className="w-5 h-5 text-accent mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-primary-dark">
                          Predicted Exam Questions
                        </h4>
                        <p className="text-sm text-gray-600 mt-1 leading-6">
                          These are newly generated questions based on past-paper
                          patterns, recurring topics, and lecturer note signals.
                          Each question is a reformulation — close to a real past
                          question but reworded for the upcoming exam.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {generatedQuestions.map((question, index) => {
                      const pct = Math.round((question.probability || 0) * 100);
                      const barColor =
                        pct >= 75
                          ? "bg-green-500"
                          : pct >= 50
                            ? "bg-yellow-400"
                            : "bg-red-400";
                      return (
                        <div
                          key={`${selectedCourseRecord._id}-${index}`}
                          className="rounded-xl border border-gray-100 p-4"
                        >
                          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
                            <p className="text-sm font-semibold text-primary-dark">
                              Predicted Question {index + 1}
                            </p>
                            <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                              <span className="px-2 py-1 rounded-full bg-gray-100">
                                {question.topicName || "Course Pattern"}
                              </span>
                              <span className="px-2 py-1 rounded-full bg-gray-100">
                                {question.questionType || "Theory"}
                              </span>
                              <span className="px-2 py-1 rounded-full bg-gray-100">
                                {question.difficulty || "Medium"}
                              </span>
                              {question.appearedInYears?.length > 0 && (
                                <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-600">
                                  {question.appearedInYears.join(", ")}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Probability bar */}
                          <div className="mb-3">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-gray-500">Likelihood of appearing</span>
                              <span
                                className={`text-sm font-bold ${
                                  pct >= 75
                                    ? "text-green-600"
                                    : pct >= 50
                                      ? "text-yellow-600"
                                      : "text-red-500"
                                }`}
                              >
                                {pct}%
                              </span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2">
                              <div
                                className={`${barColor} h-2 rounded-full transition-all`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <p className="text-sm text-gray-800 font-medium leading-6">
                            {question.text}
                          </p>

                          {question.sourceQuestion && (
                            <details className="mt-3">
                              <summary className="text-xs text-gray-400 cursor-pointer select-none hover:text-gray-600">
                                View source past question
                              </summary>
                              <p className="text-xs text-gray-500 mt-1 leading-5 pl-2 border-l-2 border-gray-200">
                                {question.sourceQuestion}
                              </p>
                            </details>
                          )}

                          {question.rationale && (
                            <p className="text-xs text-gray-400 mt-2 leading-5">
                              {question.rationale}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="rounded-xl bg-gray-50 p-6 text-sm text-gray-500 space-y-3">
                  <div className="flex items-start gap-3">
                    <DocumentTextIcon className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-primary-dark text-sm">
                        No predicted questions yet
                      </p>
                      <p className="mt-1 leading-6">
                        Upload past questions and notes for this course, then
                        run &ldquo;Generate Predictions&rdquo; from the
                        Predictions page to generate reformulated exam
                        questions with probability scores.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {selectedPrediction?.insights?.length > 0 && (
                <div className="rounded-2xl border border-accent/10 bg-accent/5 p-4">
                  <div className="flex items-start gap-3">
                    <SparklesIcon className="w-5 h-5 text-accent mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-primary-dark">
                        Prediction Insights
                      </h4>
                      <ul className="mt-2 space-y-2">
                        {selectedPrediction.insights
                          .slice(0, 3)
                          .map((insight, index) => (
                            <li
                              key={index}
                              className="text-sm text-gray-600 leading-6"
                            >
                              {insight}
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default Questions;
