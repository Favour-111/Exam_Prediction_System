import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpenIcon,
  PlusIcon,
  FireIcon,
  MagnifyingGlassIcon,
  AcademicCapIcon,
} from "@heroicons/react/24/outline";
import useStore from "../store/useStore";
import toast from "react-hot-toast";

const Topics = () => {
  const {
    topics,
    courses,
    loading,
    selectedCourse,
    setSelectedCourse,
    fetchCourses,
    createCourse,
    fetchTopics,
    createTopic,
    updateTopicEmphasis,
    user,
  } = useStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [pageError, setPageError] = useState("");
  const [newTopic, setNewTopic] = useState({
    name: "",
    description: "",
    lecturerEmphasis: 5,
  });
  const [newCourse, setNewCourse] = useState({
    name: "",
    code: "",
    description: "",
    department: user?.department || "",
    semester: "First",
    academicYear: "",
  });
  const [editingEmphasis, setEditingEmphasis] = useState({});

  useEffect(() => {
    setNewCourse((current) => ({
      ...current,
      department: current.department || user?.department || "",
    }));
  }, [user?.department]);

  useEffect(() => {
    fetchCourses().catch((error) => {
      const message = error.response?.data?.message || "Failed to load courses";
      setPageError(message);
      toast.error(message);
    });
  }, [fetchCourses]);

  useEffect(() => {
    if (!selectedCourse) {
      return;
    }

    setPageError("");

    fetchTopics(selectedCourse).catch((error) => {
      const message = error.response?.data?.message || "Failed to load topics";
      setPageError(message);
      toast.error(message);
    });
  }, [selectedCourse, fetchTopics]);

  const handleCreateTopic = async () => {
    if (!newTopic.name.trim()) {
      toast.error("Topic name is required");
      return;
    }

    if (!selectedCourse) {
      toast.error("Select a course before creating a topic");
      return;
    }

    try {
      setPageError("");
      await createTopic({ ...newTopic, course: selectedCourse });
      toast.success("Topic created successfully");
      setShowModal(false);
      setNewTopic({ name: "", description: "", lecturerEmphasis: 5 });
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to create topic";
      setPageError(message);
      toast.error(message);
    }
  };

  const handleCreateCourse = async () => {
    if (!newCourse.name.trim()) {
      toast.error("Course name is required");
      return;
    }

    if (!newCourse.code.trim()) {
      toast.error("Course code is required");
      return;
    }

    if (!newCourse.department.trim()) {
      toast.error("Department is required");
      return;
    }

    try {
      setPageError("");
      const createdCourse = await createCourse({
        ...newCourse,
        code: newCourse.code.trim().toUpperCase(),
      });
      setSelectedCourse(createdCourse._id);
      toast.success("Course created successfully");
      setShowCourseModal(false);
      setNewCourse({
        name: "",
        code: "",
        description: "",
        department: user?.department || "",
        semester: "First",
        academicYear: "",
      });
      await fetchTopics(createdCourse._id);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to create course";
      setPageError(message);
      toast.error(message);
    }
  };

  const handleEmphasisChange = async (topicId, emphasis) => {
    try {
      await updateTopicEmphasis(topicId, parseInt(emphasis, 10));
      toast.success("Emphasis updated");
      setEditingEmphasis({});
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update emphasis");
    }
  };

  const filteredTopics = topics.filter((topic) =>
    topic.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  const canManageTopics = user?.role === "admin" || user?.role === "lecturer";

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div
        variants={itemVariants}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-primary-dark flex items-center gap-2">
            <BookOpenIcon className="w-7 h-7 text-accent" />
            Topics Management
          </h2>
          <p className="text-gray-500 mt-1">
            Manage course topics and lecturer emphasis weights
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedCourse || ""}
            onChange={(e) => setSelectedCourse(e.target.value || null)}
            className="input-field min-w-56"
          >
            <option value="">Select Course</option>
            {courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.code} - {course.name}
              </option>
            ))}
          </select>

          {canManageTopics && (
            <button
              onClick={() => setShowCourseModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <AcademicCapIcon className="w-5 h-5" />
              Create Course
            </button>
          )}

          {canManageTopics && (
            <button
              onClick={() => setShowModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <PlusIcon className="w-5 h-5" />
              Add Topic
            </button>
          )}
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="relative">
        <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search topics..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="input-field pl-12 w-full md:w-96"
        />
      </motion.div>

      {pageError && (
        <motion.div
          variants={itemVariants}
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {pageError}
        </motion.div>
      )}

      {!loading && courses.length === 0 && (
        <motion.div
          variants={itemVariants}
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          No courses are available yet, so topics cannot be created. Create or
          seed a course first.
        </motion.div>
      )}

      {filteredTopics.length > 0 ? (
        <motion.div
          variants={itemVariants}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredTopics.map((topic) => (
            <motion.div
              key={topic._id}
              whileHover={{ scale: 1.02 }}
              className="card"
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-primary-dark">
                  {topic.name}
                </h3>
                <div
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    (topic.predictedProbability || 0) >= 0.7
                      ? "bg-green-100 text-green-700"
                      : (topic.predictedProbability || 0) >= 0.4
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {Math.round((topic.predictedProbability || 0) * 100)}%
                </div>
              </div>

              <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                {topic.description || "No description provided"}
              </p>

              <div className="mb-4">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-gray-600 flex items-center gap-1">
                    <FireIcon
                      className={`w-4 h-4 ${(topic.lecturerEmphasis || 5) >= 7 ? "text-orange-500" : "text-gray-300"}`}
                    />
                    Lecturer Emphasis
                  </span>
                  <span className="font-semibold text-primary-dark">
                    {topic.lecturerEmphasis || 5}/10
                  </span>
                </div>

                {canManageTopics ? (
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={
                      editingEmphasis[topic._id] ?? topic.lecturerEmphasis ?? 5
                    }
                    onChange={(e) =>
                      setEditingEmphasis({
                        ...editingEmphasis,
                        [topic._id]: e.target.value,
                      })
                    }
                    onMouseUp={(e) =>
                      handleEmphasisChange(topic._id, e.target.value)
                    }
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-accent"
                  />
                ) : (
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full"
                      style={{
                        width: `${(topic.lecturerEmphasis || 5) * 10}%`,
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-gray-400 pt-3 border-t border-gray-100">
                <span>Frequency: {topic.frequency || 0} questions</span>
                {topic.lastAppeared && (
                  <span>
                    Last: {new Date(topic.lastAppeared).toLocaleDateString()}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <motion.div
          variants={itemVariants}
          className="card bg-gray-50 text-sm text-gray-500"
        >
          {selectedCourse
            ? "No topics were found for this course yet."
            : "Select a course to manage its topics."}
        </motion.div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
          >
            <h3 className="text-xl font-bold text-primary-dark mb-4">
              Add New Topic
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Topic Name
                </label>
                <input
                  type="text"
                  value={newTopic.name}
                  onChange={(e) =>
                    setNewTopic({ ...newTopic, name: e.target.value })
                  }
                  className="input-field"
                  placeholder="e.g., Data Structures"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newTopic.description}
                  onChange={(e) =>
                    setNewTopic({ ...newTopic, description: e.target.value })
                  }
                  className="input-field"
                  rows={3}
                  placeholder="Brief description of the topic"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Lecturer Emphasis: {newTopic.lecturerEmphasis}/10
                </label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={newTopic.lecturerEmphasis}
                  onChange={(e) =>
                    setNewTopic({
                      ...newTopic,
                      lecturerEmphasis: parseInt(e.target.value, 10),
                    })
                  }
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-accent"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 px-4 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTopic}
                disabled={loading || !selectedCourse}
                className="flex-1 btn-primary"
              >
                {loading ? "Creating..." : "Create Topic"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {showCourseModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6"
          >
            <h3 className="text-xl font-bold text-primary-dark mb-4">
              Create Course
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Course Name
                </label>
                <input
                  type="text"
                  value={newCourse.name}
                  onChange={(e) =>
                    setNewCourse({ ...newCourse, name: e.target.value })
                  }
                  className="input-field"
                  placeholder="e.g., Data Structures and Algorithms"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Course Code
                  </label>
                  <input
                    type="text"
                    value={newCourse.code}
                    onChange={(e) =>
                      setNewCourse({ ...newCourse, code: e.target.value })
                    }
                    className="input-field"
                    placeholder="e.g., CS201"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department
                  </label>
                  <input
                    type="text"
                    value={newCourse.department}
                    onChange={(e) =>
                      setNewCourse({ ...newCourse, department: e.target.value })
                    }
                    className="input-field"
                    placeholder="e.g., Computer Science"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newCourse.description}
                  onChange={(e) =>
                    setNewCourse({ ...newCourse, description: e.target.value })
                  }
                  className="input-field"
                  rows={3}
                  placeholder="Brief description of the course"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Semester
                  </label>
                  <select
                    value={newCourse.semester}
                    onChange={(e) =>
                      setNewCourse({ ...newCourse, semester: e.target.value })
                    }
                    className="input-field"
                  >
                    <option value="First">First</option>
                    <option value="Second">Second</option>
                    <option value="Summer">Summer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={newCourse.academicYear}
                    onChange={(e) =>
                      setNewCourse({
                        ...newCourse,
                        academicYear: e.target.value,
                      })
                    }
                    className="input-field"
                    placeholder="e.g., 2025-2026"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCourseModal(false)}
                className="flex-1 py-2.5 px-4 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateCourse}
                disabled={loading}
                className="flex-1 btn-primary"
              >
                {loading ? "Creating..." : "Create Course"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default Topics;
