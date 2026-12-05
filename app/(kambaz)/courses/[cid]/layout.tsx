"use client";

import { ReactNode, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import CourseNavigation from "./Navigation";
import { FaAlignJustify } from "react-icons/fa6";
import Breadcrumb from "./Breadcrumb";
import { useCoursesStore } from "../../store/coursesStore";
import * as coursesClient from "../../courses/client";
import { useAccountContext } from "../../account/AccountContext";

export default function CoursesLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { cid } = useParams();
  const router = useRouter();

  const courseId = typeof cid === "string" ? cid : "";

  const courses = useCoursesStore((state) => state.courses);
  const setCourses = useCoursesStore((state) => state.setCourses);
  const { currentUser } = useAccountContext();
  const [coursesLoaded, setCoursesLoaded] = useState(false);

  const course = courses.find((c) => c._id === courseId);

  const isEnrolled = courses.some((item) => item._id === courseId);

  const [showCourseNav, setShowCourseNav] = useState(true);

  useEffect(() => {
    const loadCourses = async () => {
      if (!currentUser) {
        setCourses([]);
        setCoursesLoaded(true);
        return;
      }
      try {
        setCourses(await coursesClient.findMyCourses());
      } catch {
        setCourses([]);
      } finally {
        setCoursesLoaded(true);
      }
    };
    loadCourses();
  }, [currentUser, setCourses]);

  useEffect(() => {
    if (coursesLoaded && (!currentUser || !isEnrolled)) {
      router.replace("/dashboard");
    }
  }, [coursesLoaded, currentUser, isEnrolled, router]);

  if (!coursesLoaded || !currentUser || !isEnrolled) {
    return null;
  }

  return (
    <div id="wd-courses">
      <h2 className="text-2xl font-semibold text-red-600">
        <FaAlignJustify
          className="me-4 mb-1 inline cursor-pointer text-xl"
          onClick={() => setShowCourseNav(!showCourseNav)}
          title="Toggle course navigation"
        />

        <Breadcrumb course={course} />

        <span className="ms-2 text-base text-neutral-500">({course?._id})</span>
      </h2>

      <hr className="my-3" />

      <div className="flex gap-4">
        {showCourseNav ? (
          <div className="hidden w-[140px] shrink-0 md:block">
            <CourseNavigation cid={courseId} />
          </div>
        ) : null}

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
