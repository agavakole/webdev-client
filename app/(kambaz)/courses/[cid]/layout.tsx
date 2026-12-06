"use client";

import { ReactNode, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import CourseNavigation from "./Navigation";
import { FaAlignJustify } from "react-icons/fa6";
import Breadcrumb from "./Breadcrumb";
import { useCoursesStore } from "../../store/coursesStore";
import { useEnrollmentsStore } from "../../store/enrollmentsStore";
import { useAccountContext } from "../../account/AccountContext";
import * as client from "../client";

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
  const enrollments = useEnrollmentsStore((state) => state.enrollments);
  const setEnrollments = useEnrollmentsStore((state) => state.setEnrollments);
  const { currentUser } = useAccountContext();

  const course = courses.find((c) => c._id === courseId);

  const isEnrolled = enrollments.some(
    (enrollment) =>
      enrollment.user === currentUser?._id && enrollment.course === courseId,
  );

  const [showCourseNav, setShowCourseNav] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCourseAccess = async () => {
      if (!currentUser) {
        setCourses([]);
        setEnrollments([]);
        setLoading(false);
        router.replace("/dashboard");
        return;
      }

      try {
        const enrolledCourses = await client.findMyCourses();
        setCourses(enrolledCourses);
        setEnrollments(
          enrolledCourses.map((item: { _id: string }) => ({
            _id: `${currentUser._id}-${item._id}`,
            user: currentUser._id,
            course: item._id,
          }))
        );
      } catch {
        setCourses([]);
        setEnrollments([]);
      } finally {
        setLoading(false);
      }
    };

    loadCourseAccess();
  }, [currentUser, router, setCourses, setEnrollments]);

  useEffect(() => {
    if (!loading && (!currentUser || !isEnrolled)) {
      router.replace("/dashboard");
    }
  }, [currentUser, isEnrolled, loading, router]);

  if (loading || !currentUser || !isEnrolled) {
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
