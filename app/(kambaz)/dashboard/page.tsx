"use client";
import { useEffect, useState } from "react";
import CourseCard from "./CourseCard";
import { emptyCourse, useCoursesStore, type Course } from "../store/coursesStore";
import { useAccountContext } from "../account/AccountContext";
import * as client from "../courses/client";
import * as enrollmentClient from "../courses/enrollments/client";

export default function Dashboard() {
  const courses = useCoursesStore((state) => state.courses);
  const setCourses = useCoursesStore((state) => state.setCourses);
  const addCourse = useCoursesStore((state) => state.addCourse);
  const deleteCourse = useCoursesStore((state) => state.deleteCourse);
  const updateCourse = useCoursesStore((state) => state.updateCourse);
  const { currentUser } = useAccountContext();
  const [course, setCourse] = useState<Course>(emptyCourse);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCourses = async () => {
      if (!currentUser) { setCourses([]); return; }
      try {
        setCourses(await client.findMyCourses());
        if (currentUser.role === "STUDENT") setAvailableCourses(await client.fetchAllCourses());
      } catch { setError("Unable to load courses."); }
    };
    loadCourses();
  }, [currentUser, setCourses]);

  const onEnroll = async (courseId: string) => {
    try {
      await enrollmentClient.enrollIntoCourse(courseId);
      setCourses(await client.findMyCourses());
    } catch { setError("Unable to enroll in this course."); }
  };
  const onAddCourse = async () => {
    try { const created = await client.createCourse(course); addCourse(created); setCourse(emptyCourse); }
    catch { setError("Unable to create course."); }
  };
  const onDeleteCourse = async (courseId: string) => {
    try { await client.deleteCourse(courseId); deleteCourse(courseId); }
    catch { setError("Unable to delete course."); }
  };
  const onUpdateCourse = async () => {
    try { const saved = await client.updateCourse(course); updateCourse(saved); }
    catch { setError("Unable to update course."); }
  };

  return <div id="wd-dashboard">
    <h1 id="wd-dashboard-title" className="text-2xl font-semibold">Dashboard</h1><hr className="my-3" />
    {error && <p className="mb-3 text-red-700">{error}</p>}
    {currentUser?.role === "FACULTY" && <section className="mb-6 max-w-xl">
      <h2 className="mb-2 text-lg font-semibold">Create a Course</h2>
      <input value={course.name} onChange={e => setCourse({ ...course, name: e.target.value })} placeholder="Course name" className="mb-2 block w-full rounded border p-2" />
      <input value={course.number} onChange={e => setCourse({ ...course, number: e.target.value })} placeholder="Course number" className="mb-2 block w-full rounded border p-2" />
      <textarea value={course.description} onChange={e => setCourse({ ...course, description: e.target.value })} placeholder="Course description" className="mb-2 block w-full rounded border p-2" />
      <div className="flex gap-2"><button onClick={onAddCourse} className="rounded bg-blue-600 px-3 py-2 text-white">Add Course</button><button onClick={onUpdateCourse} className="rounded border px-3 py-2">Update Selected</button></div>
    </section>}
    {currentUser?.role === "STUDENT" && <section className="mb-6">
      <h2 className="mb-2 text-lg font-semibold">Find a Course</h2>
      <div className="divide-y rounded border">{availableCourses.filter(item => !courses.some(enrolled => enrolled._id === item._id)).map(item => <div key={item._id} className="flex items-center justify-between gap-3 p-3"><div><p className="font-medium">{item.name}</p><p className="text-sm text-neutral-600">{item.number}</p></div><button onClick={() => onEnroll(item._id)} className="rounded bg-blue-600 px-3 py-2 text-white">Enroll</button></div>)}</div>
    </section>}
    <h2 id="wd-dashboard-published" className="mb-3 text-xl font-semibold">{currentUser?.role === "FACULTY" ? "My Courses" : "Enrolled Courses"} ({courses.length})</h2>
    <div id="wd-dashboard-courses" className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {courses.map(item => <CourseCard key={item._id} course={item} onEdit={() => setCourse(item)} onDelete={() => onDeleteCourse(item._id)} showControls={currentUser?.role === "FACULTY"} />)}
    </div>
  </div>;
}
