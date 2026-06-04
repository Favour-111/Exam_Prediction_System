import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "../services/api";

const getErrorMessage = (error, fallbackMessage) => {
  if (
    Array.isArray(error.response?.data?.errors) &&
    error.response.data.errors.length > 0
  ) {
    return error.response.data.errors.map((item) => item.msg).join(", ");
  }

  return error.response?.data?.message || fallbackMessage;
};

const slugify = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "core-course-material";

const getQuestionStudyArea = (question) =>
  question.conceptLabel || question.topic?.name || "Core Course Material";

const getPredictionCourseId = (prediction) => {
  if (!prediction?.course) {
    return null;
  }

  return typeof prediction.course === "string"
    ? prediction.course
    : prediction.course._id || null;
};

const deriveStudyAreasFromQuestions = (questions = []) =>
  Object.values(
    questions.reduce((accumulator, question) => {
      const name = getQuestionStudyArea(question);
      const id = `derived-${slugify(name)}`;

      if (!accumulator[id]) {
        accumulator[id] = {
          _id: id,
          name,
          predictedProbability: 0,
          lecturerEmphasis: 5,
          questionCount: 0,
        };
      }

      accumulator[id].questionCount += 1;
      accumulator[id].predictedProbability = Math.max(
        accumulator[id].predictedProbability,
        question.predictedProbability || 0,
      );

      return accumulator;
    }, {}),
  ).sort(
    (first, second) =>
      (second.predictedProbability || 0) - (first.predictedProbability || 0),
  );

const mapPredictionStudyAreas = (prediction, questions = []) => {
  // Prefer aiGeneratedQuestions (new flow) — group by topic
  if (
    Array.isArray(prediction?.aiGeneratedQuestions) &&
    prediction.aiGeneratedQuestions.length > 0
  ) {
    const byTopic = {};
    prediction.aiGeneratedQuestions.forEach((q, i) => {
      const name = q.topic || "General";
      if (!byTopic[name]) {
        byTopic[name] = { total: 0, count: 0 };
      }
      byTopic[name].total += q.probability || 0;
      byTopic[name].count += 1;
    });
    return Object.entries(byTopic)
      .map(([name, { total, count }], index) => ({
        _id: `ai-topic-${slugify(name)}-${index}`,
        name,
        predictedProbability: Math.round(total / count) / 100,
        lecturerEmphasis: 5,
        questionCount: count,
      }))
      .sort((a, b) => b.predictedProbability - a.predictedProbability);
  }

  // Legacy: topicPredictions
  if (prediction?.topicPredictions?.length > 0) {
    const counts = questions.reduce((accumulator, question) => {
      const areaName = getQuestionStudyArea(question);
      accumulator[areaName] = (accumulator[areaName] || 0) + 1;
      return accumulator;
    }, {});
    return prediction.topicPredictions.map((area, index) => ({
      _id: area.topic || area.topicName || `predicted-${index}`,
      name: area.topicName,
      predictedProbability: area.probability || 0,
      lecturerEmphasis: 5,
      confidence: area.confidence,
      questionCount: counts[area.topicName] || 0,
    }));
  }

  return deriveStudyAreasFromQuestions(questions);
};

const useStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      authInitialized: false,

      sidebarOpen: true,
      loading: false,

      courses: [],
      selectedCourse: null,
      predictions: null,
      topics: [],
      questions: [],
      analytics: null,

      login: async (email, password) => {
        set({ loading: true });
        try {
          const response = await api.post("/auth/login", { email, password });
          const { token, ...userData } = response.data.data;
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
          set({
            user: userData,
            token,
            isAuthenticated: true,
            authInitialized: true,
            loading: false,
          });
          return { success: true };
        } catch (error) {
          set({ loading: false, authInitialized: true });
          return {
            success: false,
            message: getErrorMessage(error, "Login failed"),
          };
        }
      },

      register: async (userData) => {
        set({ loading: true });
        try {
          const response = await api.post("/auth/register", userData);
          const { token, ...user } = response.data.data;
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
          set({
            user,
            token,
            isAuthenticated: true,
            authInitialized: true,
            loading: false,
          });
          return { success: true };
        } catch (error) {
          set({ loading: false, authInitialized: true });
          return {
            success: false,
            message: getErrorMessage(error, "Registration failed"),
          };
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          authInitialized: true,
          courses: [],
          selectedCourse: null,
          predictions: null,
          topics: [],
          questions: [],
        });
        delete api.defaults.headers.common["Authorization"];
      },

      toggleSidebar: () =>
        set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setLoading: (loading) => set({ loading }),

      setSelectedCourse: (course) => set({ selectedCourse: course || null }),

      fetchCourses: async () => {
        set({ loading: true });
        try {
          const response = await api.get("/courses");
          const courses = response.data.data || [];
          const selectedCourse = get().selectedCourse;
          const stillValid = courses.some(
            (course) => course._id === selectedCourse,
          );

          set({
            courses,
            selectedCourse:
              stillValid || courses.length === 0
                ? selectedCourse
                : courses[0]._id,
            loading: false,
          });

          return courses;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      createCourse: async (courseData) => {
        set({ loading: true });
        try {
          const response = await api.post("/courses", courseData);
          const newCourse = response.data.data;
          const refreshedCourses = await get().fetchCourses();
          const matchingCourse = refreshedCourses.find(
            (course) => course._id === newCourse._id,
          );

          set({
            selectedCourse: matchingCourse?._id || newCourse._id,
            loading: false,
          });

          return matchingCourse || newCourse;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      deleteCourse: async (courseId) => {
        set({ loading: true });
        try {
          await api.delete(`/courses/${courseId}`);
          const refreshedCourses = await get().fetchCourses();
          const selectedCourse = get().selectedCourse;

          set({
            selectedCourse: refreshedCourses.some(
              (course) => course._id === selectedCourse,
            )
              ? selectedCourse
              : refreshedCourses[0]?._id || null,
            predictions: null,
            topics: [],
            questions: [],
            loading: false,
          });
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      fetchTopics: async (courseId) => {
        set({ loading: true });
        try {
          const selectedCourse = courseId || get().selectedCourse;
          if (!selectedCourse) {
            set({ topics: [], loading: false });
            return [];
          }

          const response = await api.get("/questions", {
            params: { course: selectedCourse, limit: 200 },
          });
          const questions = response.data.data || [];
          const currentPrediction = get().predictions;
          const topics =
            getPredictionCourseId(currentPrediction) === selectedCourse
              ? mapPredictionStudyAreas(currentPrediction, questions)
              : deriveStudyAreasFromQuestions(questions);
          set({ topics, loading: false });
          return topics;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      fetchQuestions: async (filters = {}) => {
        set({ loading: true });
        try {
          const selectedCourse = get().selectedCourse;
          const params = {
            ...(selectedCourse ? { course: selectedCourse } : {}),
            ...filters,
          };
          const response = await api.get("/questions", { params });
          const questions = response.data.data;
          const selectedCourseId = params.course || null;
          const currentPrediction = get().predictions;

          set({
            questions,
            topics:
              selectedCourseId &&
              getPredictionCourseId(currentPrediction) === selectedCourseId
                ? mapPredictionStudyAreas(currentPrediction, questions)
                : get().topics,
            loading: false,
          });
          return questions;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      fetchPredictions: async (courseId) => {
        set({ loading: true });
        try {
          const selectedCourse = courseId || get().selectedCourse;
          if (!selectedCourse) {
            set({ predictions: null, loading: false });
            return null;
          }

          const response = await api.get("/predictions/latest", {
            params: { course: selectedCourse },
          });
          set({
            predictions: response.data.data,
            topics: mapPredictionStudyAreas(
              response.data.data,
              get().questions,
            ),
            loading: false,
          });
          return response.data.data;
        } catch (error) {
          if (error.response?.status === 404) {
            set({ predictions: null, loading: false });
            return null;
          }

          set({ loading: false });
          throw error;
        }
      },

      generatePredictions: async (courseId) => {
        set({ loading: true });
        try {
          const selectedCourse = courseId || get().selectedCourse;
          const response = await api.post("/predictions/generate", {
            course: selectedCourse,
          });
          set({
            predictions: response.data.data,
            topics: mapPredictionStudyAreas(
              response.data.data,
              get().questions,
            ),
            loading: false,
          });
          return response.data.data;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      // Extract text from a single file without saving it
      extractFileText: async (formData) => {
        const response = await api.post("/upload/extract", formData);
        return response.data;
      },

      // Generate predictions from raw user-edited text blocks
      generateFromText: async (courseId, papers, lecturerNotes) => {
        set({ loading: true });
        try {
          const response = await api.post("/predictions/generate-from-text", {
            course: courseId,
            papers,
            lecturerNotes: lecturerNotes || "",
          });
          set({
            predictions: response.data.data,
            topics: mapPredictionStudyAreas(
              response.data.data,
              get().questions,
            ),
            loading: false,
          });
          return response.data.data;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      uploadQuestions: async (formData) => {
        set({ loading: true });
        try {
          const response = await api.post("/upload/questions", formData);
          set({ loading: false });
          return response.data;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      trainModel: async (courseId) => {
        set({ loading: true });
        try {
          const selectedCourse = courseId || get().selectedCourse;
          const response = await api.post("/predictions/train-model", {
            course: selectedCourse,
          });
          set({ loading: false });
          return response.data;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      createTopic: async (topicData) => {
        set({ loading: true });
        try {
          const response = await api.post("/topics", topicData);
          const newTopic = response.data.data;
          const selectedCourse = topicData.course || get().selectedCourse;

          if (selectedCourse) {
            const refreshedTopics = await get().fetchTopics(selectedCourse);
            set({ topics: refreshedTopics, loading: false });
          } else {
            set((state) => ({
              topics: [...state.topics, newTopic],
              loading: false,
            }));
          }

          return newTopic;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      updateTopicEmphasis: async (topicId, emphasis) => {
        const response = await api.put(`/topics/${topicId}/emphasis`, {
          lecturerEmphasis: emphasis,
        });
        set((state) => ({
          topics: state.topics.map((topic) =>
            topic._id === topicId ? response.data.data : topic,
          ),
        }));
        return response.data.data;
      },

      initializeAuth: async () => {
        const { token, user, isAuthenticated, authInitialized } = get();

        if (authInitialized) {
          return;
        }

        if (!token) {
          delete api.defaults.headers.common["Authorization"];
          set({ authInitialized: true });
          return;
        }

        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

        if (user && isAuthenticated) {
          set({ authInitialized: true });
          return;
        }

        try {
          const response = await api.get("/auth/me");
          set({
            user: response.data.data,
            isAuthenticated: true,
            authInitialized: true,
          });
        } catch (error) {
          delete api.defaults.headers.common["Authorization"];
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            authInitialized: true,
            selectedCourse: null,
          });
        }
      },
    }),
    {
      name: "exam-prediction-storage",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        selectedCourse: state.selectedCourse,
      }),
    },
  ),
);

export default useStore;
