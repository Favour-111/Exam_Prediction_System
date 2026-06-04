import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AcademicCapIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  FolderOpenIcon,
  TrashIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import useStore from "../store/useStore";

const emptyCourse = {
  name: "",
  code: "",
  description: "",
  department: "",
  semester: "First",
  academicYear: "",
};

const Courses = () => {
  const {
    courses,
    selectedCourse,
    setSelectedCourse,
    fetchCourses,
    createCourse,
    deleteCourse,
    loading,
    user,
  } = useStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [pageError, setPageError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [coursePendingDelete, setCoursePendingDelete] = useState(null);
  const [deleteConfirmationCode, setDeleteConfirmationCode] = useState("");
  const [newCourse, setNewCourse] = useState({
    ...emptyCourse,
    department: user?.department || "",
  });

  useEffect(() => {
    fetchCourses().catch((error) => {
      const message = error.response?.data?.message || "Failed to load courses";
      setPageError(message);
      toast.error(message);
    });
  }, [fetchCourses]);

  useEffect(() => {
    setNewCourse((current) => ({
      ...current,
      department: current.department || user?.department || "",
    }));
  }, [user?.department]);

  const filteredCourses = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return courses;
    }

    return courses.filter((course) =>
      [course.name, course.code, course.department]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalizedQuery)),
    );
  }, [courses, searchQuery]);

  const handleCreateCourse = async () => {
    if (!newCourse.name.trim()) {
      toast.error("Course name is required");
      return;
    }

    if (!newCourse.code.trim()) {
      toast.error("Course code is required");
      return;
    }

    const courseDepartment = user?.department || newCourse.department;

    if (!courseDepartment.trim()) {
      toast.error("Department is required");
      return;
    }

    try {
      setPageError("");
      const createdCourse = await createCourse({
        ...newCourse,
        code: newCourse.code.trim().toUpperCase(),
        department: courseDepartment,
      });
      setSelectedCourse(createdCourse._id);
      setShowCreateModal(false);
      setNewCourse({
        ...emptyCourse,
        department: user?.department || "",
      });
      toast.success("Course created successfully");
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to create course";
      setPageError(message);
      toast.error(message);
    }
  };

  const canManageCourses = user?.role === "admin" || user?.role === "lecturer";
  const selectedCourseRecord =
    courses.find((course) => course._id === selectedCourse) || null;

  const handleDeleteCourse = async () => {
    if (!coursePendingDelete) {
      return;
    }

    if (
      deleteConfirmationCode.trim().toUpperCase() !== coursePendingDelete.code
    ) {
      toast.error("Enter the exact course code to confirm deletion");
      return;
    }

    try {
      setPageError("");
      await deleteCourse(coursePendingDelete._id);
      setCoursePendingDelete(null);
      setDeleteConfirmationCode("");
      toast.success("Course deleted successfully");
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to delete course";
      setPageError(message);
      toast.error(message);
    }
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
      <motion.div
        variants={itemVariants}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-primary-dark flex items-center gap-2">
            <AcademicCapIcon className="w-7 h-7 text-accent" />
            Courses
          </h2>
          <p className="text-gray-500 mt-1">
            Create multiple courses and keep each course question bank separate.
          </p>
        </div>

        {canManageCourses && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <PlusIcon className="w-5 h-5" />
            Add Course
          </button>
        )}
      </motion.div>

      <motion.div variants={itemVariants} className="relative">
        <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search courses by name, code, or department..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="input-field pl-12 w-full md:w-[28rem]"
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

      {filteredCourses.length > 0 ? (
        <motion.div
          variants={itemVariants}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredCourses.map((course) => {
            const isSelected = selectedCourse === course._id;

            return (
              <div
                key={course._id}
                className={`card text-left transition-all hover:-translate-y-1 hover:shadow-lg ${
                  isSelected ? "ring-2 ring-accent bg-accent/5" : ""
                }`}
              >
                <button
                  onClick={() => setSelectedCourse(course._id)}
                  className="w-full text-left"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-accent font-semibold">
                        {course.code}
                      </p>
                      <h3 className="text-lg font-semibold text-primary-dark mt-1">
                        {course.name}
                      </h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center">
                      <FolderOpenIcon className="w-5 h-5 text-accent" />
                    </div>
                  </div>

                  <p className="text-sm text-gray-500 line-clamp-3 min-h-[4.5rem]">
                    {course.description ||
                      "No course description provided yet."}
                  </p>

                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="rounded-xl bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">Department</p>
                      <p className="text-sm font-semibold text-primary-dark mt-1">
                        {course.department}
                      </p>
                    </div>
                    <div className="rounded-xl bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">Questions</p>
                      <p className="text-sm font-semibold text-primary-dark mt-1">
                        {course.questionCount || 0}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-400 pt-4 mt-4 border-t border-gray-100">
                    <span>{course.semester || "First"} Semester</span>
                    <span>
                      {course.academicYear || "Academic year not set"}
                    </span>
                  </div>
                </button>

                {canManageCourses && (
                  <div className="pt-4 mt-4 border-t border-gray-100 flex justify-end">
                    <button
                      onClick={() => {
                        setSelectedCourse(course._id);
                        setCoursePendingDelete(course);
                        setDeleteConfirmationCode("");
                      }}
                      className="px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 transition-colors flex items-center gap-2"
                    >
                      <TrashIcon className="w-4 h-4" />
                      Delete Course
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </motion.div>
      ) : (
        <motion.div
          variants={itemVariants}
          className="card bg-gray-50 text-sm text-gray-500"
        >
          {loading
            ? "Loading courses..."
            : "No courses found yet. Create your first course and then upload questions into it."}
        </motion.div>
      )}

      {canManageCourses && selectedCourseRecord && (
        <motion.div
          variants={itemVariants}
          className="rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-red-600 font-semibold">
                  Danger Zone
                </p>
                <h3 className="text-lg font-semibold text-red-900 mt-1">
                  Delete Selected Course
                </h3>
                <p className="text-sm text-red-800 mt-2 leading-6">
                  Deleting {selectedCourseRecord.code} will hide the course and
                  deactivate its uploaded questions and topics. Existing
                  predictions for this course will also be removed.
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setCoursePendingDelete(selectedCourseRecord);
                setDeleteConfirmationCode("");
              }}
              className="px-4 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
            >
              <TrashIcon className="w-5 h-5" />
              Delete Course
            </button>
          </div>
        </motion.div>
      )}

      {showCreateModal && (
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
                    placeholder="e.g., CSC201"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department
                  </label>
                  <input
                    type="text"
                    value={user?.department || newCourse.department}
                    readOnly
                    className="input-field bg-gray-50 text-gray-500 cursor-not-allowed"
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
                onClick={() => setShowCreateModal(false)}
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

      {coursePendingDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6"
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                <TrashIcon className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-primary-dark">
                  Delete Course
                </h3>
                <p className="text-sm text-gray-600 mt-2 leading-6">
                  This action cannot be undone from the interface. Type{" "}
                  <span className="font-semibold text-primary-dark">
                    {coursePendingDelete.code}
                  </span>{" "}
                  to confirm deletion.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-800 leading-6">
              The course, its active questions, its linked topics, and saved
              prediction runs will be removed from the active platform view.
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirm Course Code
              </label>
              <input
                type="text"
                value={deleteConfirmationCode}
                onChange={(e) =>
                  setDeleteConfirmationCode(e.target.value.toUpperCase())
                }
                className="input-field"
                placeholder={`Type ${coursePendingDelete.code}`}
              />
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setCoursePendingDelete(null);
                  setDeleteConfirmationCode("");
                }}
                className="flex-1 py-2.5 px-4 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteCourse}
                disabled={loading}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-60"
              >
                {loading ? "Deleting..." : "Delete Course"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default Courses;
