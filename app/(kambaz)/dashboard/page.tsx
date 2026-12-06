"use client";

import { useEffect, useState } from "react";
import CourseCard from "./CourseCard";
import {
  emptyCourse,
  useCoursesStore,
  type Course,
} from "../store/coursesStore";
import { useEnrollmentsStore } from "../store/enrollmentsStore";
import { useAccountContext } from "../account/AccountContext";
import * as client from "../courses/client";
import * as enrollmentClient from "../courses/enrollments/client";

export default function Dashboard() {
  const courses = useCoursesStore((state) => state.courses);
  const setCourses = useCoursesStore((state) => state.setCourses);
  const addCourse = useCoursesStore((state) => state.addCourse);
  const deleteCourse = useCoursesStore((state) => state.deleteCourse);
  const updateCourse = useCoursesStore((state) => state.updateCourse);
  const setEnrollments = useEnrollmentsStore((state) => state.setEnrollments);
  const enroll = useEnrollmentsStore((state) => state.enroll);
  const unenroll = useEnrollmentsStore((state) => state.unenroll);
  const { currentUser } = useAccountContext();

  const [course, setCourse] = useState<Course>({ ...emptyCourse });
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCourses = async () => {
      if (!currentUser) {
        setCourses([]);
        setAllCourses([]);
        setEnrollments([]);
        return;
      }

      try {
        const enrolledCourses = await client.findMyCourses();
        const publishedCourses = await client.fetchAllCourses();
        setCourses(enrolledCourses);
        setAllCourses(publishedCourses);
        setEnrollments(
          enrolledCourses.map((item: Course) => ({
            _id: `${currentUser._id}-${item._id}`,
            user: currentUser._id,
            course: item._id,
          }))
        );
      } catch {
        setCourses([]);
        setAllCourses([]);
        setEnrollments([]);
        setError("Unable to load courses from the database.");
      }
    };

    loadCourses();
  }, [currentUser, setCourses, setEnrollments]);

  const onAddCourse = async () => {
    try {
      const newCourse = await client.createCourse(course);
      addCourse(newCourse);
      setAllCourses([...allCourses, newCourse]);

      if (currentUser) {
        enroll(currentUser._id, newCourse._id);
      }

      setCourse({ ...emptyCourse });
      setError("");
    } catch {
      setError("Unable to create course.");
    }
  };

  const onDeleteCourse = async (courseId: string) => {
    try {
      await client.deleteCourse(courseId);
      deleteCourse(courseId);
      setAllCourses(allCourses.filter((item) => item._id !== courseId));

      if (currentUser) {
        unenroll(currentUser._id, courseId);
      }
    } catch {
      setError("Unable to delete course.");
    }
  };

  const onUpdateCourse = async () => {
    try {
      const savedCourse = await client.updateCourse(course);
      updateCourse(savedCourse);
      setAllCourses(
        allCourses.map((item) => item._id === savedCourse._id ? savedCourse : item)
      );
      setError("");
    } catch {
      setError("Select a course and try again.");
    }
  };

  const onEnrollCourse = async (courseId: string) => {
    if (!currentUser) {
      return;
    }

    try {
      await enrollmentClient.enrollIntoCourse(currentUser._id, courseId);
      const selectedCourse = allCourses.find((item) => item._id === courseId);

      if (selectedCourse) {
        addCourse(selectedCourse);
        enroll(currentUser._id, courseId);
      }
    } catch {
      setError("Unable to enroll in this course.");
    }
  };

  const onUnenrollCourse = async (courseId: string) => {
    if (!currentUser) {
      return;
    }

    try {
      await enrollmentClient.unenrollFromCourse(currentUser._id, courseId);
      deleteCourse(courseId);
      unenroll(currentUser._id, courseId);
    } catch {
      setError("Unable to unenroll from this course.");
    }
  };

  const enrolledCourseIds = courses.map((item) => item._id);

  return (
    <div id="wd-dashboard">
      <h1 id="wd-dashboard-title">Dashboard</h1>
      <hr />

      <h5 className="flex flex-wrap items-center gap-2">
        New Course
        <button
          type="button"
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white"
          id="wd-add-new-course-click"
          onClick={onAddCourse}
        >
          Add
        </button>
        <button
          type="button"
          className="rounded bg-yellow-400 px-3 py-1.5 text-sm font-medium"
          id="wd-update-course-click"
          onClick={onUpdateCourse}
        >
          Update
        </button>
      </h5>

      <input
        className="mb-2 mt-2 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
        placeholder="Course name"
        value={course.name}
        onChange={(event) => setCourse({ ...course, name: event.target.value })}
        id="wd-course-name"
      />

      <textarea
        className="mb-3 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
        rows={3}
        placeholder="Course description"
        value={course.description}
        onChange={(event) =>
          setCourse({ ...course, description: event.target.value })
        }
        id="wd-course-description"
      />

      <input
        className="mb-2 block w-full max-w-xl rounded border border-neutral-300 px-3 py-1.5"
        placeholder="My course number"
        value={course.number}
        onChange={(event) => setCourse({ ...course, number: event.target.value })}
        id="wd-my-course-number"
      />

      <label className="mb-2 block">
        My course start date
        <input
          type="date"
          className="ml-2 rounded border border-neutral-300 px-3 py-1.5"
          value={course.startDate}
          onChange={(event) => setCourse({ ...course, startDate: event.target.value })}
          id="wd-course-start-date"
        />
      </label>

      {error && <p className="my-3 rounded bg-red-100 px-3 py-2 text-red-800">{error}</p>}

      <hr />

      <h2 id="wd-dashboard-published">
        My Courses ({courses.length})
      </h2>
      <hr />

      <div
        id="wd-dashboard-courses"
        className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
      >
        {courses.map((item) => (
          <CourseCard
            key={item._id}
            course={item}
            onEdit={() => setCourse(item)}
            onDelete={() => onDeleteCourse(item._id)}
          />
        ))}
      </div>

      <h2 className="mt-8 mb-3 text-xl font-semibold">All Courses ({allCourses.length})</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-300">
              <th className="p-2">Course</th>
              <th className="p-2">Number</th>
              <th className="p-2">Description</th>
              <th className="p-2">Enrollment</th>
            </tr>
          </thead>
          <tbody>
            {allCourses.map((item) => {
              const isEnrolled = enrolledCourseIds.includes(item._id);

              return (
                <tr key={item._id} className="odd:bg-neutral-50">
                  <td className="p-2">{item.name}</td>
                  <td className="p-2">{item.number}</td>
                  <td className="p-2">{item.description}</td>
                  <td className="p-2">
                    {isEnrolled ? (
                      <button
                        type="button"
                        onClick={() => onUnenrollCourse(item._id)}
                        className="rounded border border-neutral-300 px-3 py-1"
                      >
                        Unenroll
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEnrollCourse(item._id)}
                        className="rounded bg-blue-600 px-3 py-1 text-white"
                      >
                        Enroll
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
