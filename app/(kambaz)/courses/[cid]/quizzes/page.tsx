"use client";
import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useParams } from "next/navigation";
import { useAccountContext } from "../../../account/AccountContext";
import * as api from "../../../courses/quizzes/client";
import type { Quiz, QuizQuestion, QuizAttempt } from "../../../courses/quizzes/client";

const blankQuestion = (): QuizQuestion => ({ _id: crypto.randomUUID(), type: "MULTIPLE_CHOICE", title: "Question", question: "", points: 1, choices: ["", "", "", ""], correctAnswer: "0", acceptableAnswers: [""] });
const dateText = (value: string) => value ? new Date(value).toLocaleString() : "Not set";

function RichTextEditor({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: value || "",
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  useEffect(() => {
    if (editor && editor.getHTML() !== (value || "")) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) return <div className="min-h-24 rounded border p-3 text-sm text-neutral-500">Loading editor...</div>;

  return <div className="rounded border">
    <div className="flex flex-wrap gap-1 border-b bg-neutral-50 p-2">
      <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive("bold") ? "rounded border bg-blue-100 px-2 py-1 font-bold" : "rounded border px-2 py-1 font-bold"}>B</button>
      <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive("italic") ? "rounded border bg-blue-100 px-2 py-1 italic" : "rounded border px-2 py-1 italic"}>I</button>
      <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} className={editor.isActive("underline") ? "rounded border bg-blue-100 px-2 py-1 underline" : "rounded border px-2 py-1 underline"}>U</button>
      <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} className="rounded border px-2 py-1 line-through">S</button>
      <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className="rounded border px-2 py-1">• List</button>
      <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className="rounded border px-2 py-1">1. List</button>
      <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className="rounded border px-2 py-1">Quote</button>
      <button type="button" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} className="rounded border px-2 py-1 disabled:opacity-40">Undo</button>
      <button type="button" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} className="rounded border px-2 py-1 disabled:opacity-40">Redo</button>
      <span className="self-center text-xs text-neutral-500">{label}</span>
    </div>
    <EditorContent editor={editor} className="min-h-24 p-3 [&_.tiptap]:min-h-24 [&_.tiptap]:outline-none [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:pl-3" />
  </div>;
}

export default function Quizzes() {
  const { cid } = useParams<{ cid: string }>();
  const { currentUser } = useAccountContext();
  const faculty = currentUser?.role === "FACULTY";
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [view, setView] = useState("list");
  const [tab, setTab] = useState("details");
  const [sort, setSort] = useState("title");
  const [editingQuestionIds, setEditingQuestionIds] = useState<string[]>([]);
  const [questionDrafts, setQuestionDrafts] = useState<Record<string, QuizQuestion>>({});
  const [newQuestionIds, setNewQuestionIds] = useState<string[]>([]);
  const [menuQuizId, setMenuQuizId] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [accessCode, setAccessCode] = useState("");
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [lastScores, setLastScores] = useState<Record<string, QuizAttempt>>({});
  const [result, setResult] = useState<QuizAttempt | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const items = await api.findQuizzesForCourse(cid);
      setQuizzes(items);
      if (currentUser?.role === "STUDENT") {
        const scores = await Promise.all(items.map(async (item) => {
          const saved = await api.findAttempts(item._id);
          return [item._id, saved.lastAttempt] as const;
        }));
        const latest: Record<string, QuizAttempt> = {};
        scores.forEach(([quizId, saved]) => { if (saved) latest[quizId] = saved; });
        setLastScores(latest);
      }
    } catch { setError("Unable to load quizzes. Please sign in again."); }
  };
  useEffect(() => { load(); }, [cid, currentUser]);

  const points = (quiz?.questions || []).reduce((sum, question) => sum + Number(question.points || 0), 0);
  const sorted = [...quizzes].sort((a, b) => sort === "dueDate" ? (a.dueDate || "").localeCompare(b.dueDate || "") : sort === "availableDate" ? (a.availableDate || "").localeCompare(b.availableDate || "") : a.title.localeCompare(b.title));
  const open = async (item: Quiz) => {
    try {
      setQuiz(await api.findQuiz(item._id));
      const savedAttempts = faculty ? null : await api.findAttempts(item._id);
      setAttempts(savedAttempts?.lastAttempt ? [savedAttempts.lastAttempt] : []);
      setAttemptsUsed(savedAttempts?.attemptsUsed || 0);
      setView("details"); setError("");
    } catch { setError("Unable to open quiz."); }
  };
  const edit = async (item: Quiz) => {
    await open(item);
    setView("edit");
    setTab("details");
    setMenuQuizId("");
  };
  const create = async () => {
    try { const created = await api.createQuiz(cid); await load(); setQuiz(created); setTab("details"); setView("edit"); }
    catch { setError("Only faculty can create quizzes."); }
  };
  const save = async (publish = false) => {
    if (!quiz) return;
    try {
      let saved = await api.updateQuiz({ ...quiz, points });
      if (publish && !saved.published) saved = await api.publishQuiz(saved._id);
      setQuiz(saved); await load(); setView(publish ? "list" : "details");
    } catch { setError("Unable to save quiz."); }
  };
  const togglePublish = async (item: Quiz) => { try { await api.publishQuiz(item._id); await load(); } catch { setError("Unable to update publication."); } };
  const remove = async (id: string) => { if (!window.confirm("Delete this quiz?")) return; try { await api.deleteQuiz(id); await load(); } catch { setError("Unable to delete quiz."); } };
  const changeQuestion = (id: string, changes: Partial<QuizQuestion>) => {
    if (quiz) setQuiz({ ...quiz, questions: quiz.questions.map((item) => item._id === id ? { ...item, ...changes } : item) });
  };
  const start = async () => {
    if (!quiz) return;
    try {
      const savedAttempts = await api.findAttempts(quiz._id);
      const max = quiz.multipleAttempts ? quiz.allowedAttempts : 1;
      setAttempts(savedAttempts.lastAttempt ? [savedAttempts.lastAttempt] : []);
      setAttemptsUsed(savedAttempts.attemptsUsed);
      if (savedAttempts.attemptsUsed >= max) { setError("You have used all available attempts."); return; }
      if (quiz.webcamRequired) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          setWebcamStream(stream);
        } catch {
          setError("This quiz requires webcam access. Allow camera access to continue.");
          return;
        }
      }
      setAnswers({}); setQuestionIndex(0); setRemainingSeconds(quiz.timeLimit * 60); setAccessCode(""); setView("take"); setError("");
    } catch { setError("Unable to start quiz."); }
  };
  const previewSubmit = () => {
    if (!quiz) return;
    const graded = quiz.questions.map((question) => {
      const answer = answers[question._id] || "";
      let correct = false;
      if (question.type === "FILL_BLANK") {
        correct = (question.acceptableAnswers || []).some((item) => item.trim().toLowerCase() === answer.trim().toLowerCase());
      } else {
        correct = answer === String(question.correctAnswer);
      }
      return { questionId: question._id, answer, correct, pointsEarned: correct ? Number(question.points || 0) : 0 };
    });
    setResult({
      _id: "preview",
      quiz: quiz._id,
      student: currentUser?._id || "",
      showCorrectAnswers: true,
      answers: graded,
      score: graded.reduce((sum, item) => sum + item.pointsEarned, 0),
      pointsPossible: points,
      submittedAt: new Date().toISOString(),
    });
    setView("result");
  };

  const submit = async () => {
    if (!quiz) return;
    try {
      const submitted = await api.submitAttempt(quiz._id, quiz.questions.map((q) => ({ questionId: q._id, answer: q.type === "MULTIPLE_CHOICE" && q.choiceOrder && answers[q._id] !== undefined ? String(q.choiceOrder[Number(answers[q._id])]) : answers[q._id] || "" })), accessCode);
      setResult(submitted); setAttempts([submitted]); setAttemptsUsed(attemptsUsed + 1); setLastScores({ ...lastScores, [quiz._id]: submitted }); setView("result"); setError("");
    } catch (e) {
      const problem = e as { response?: { data?: { message?: string } } };
      setError(problem.response?.data?.message || "Unable to submit quiz.");
    }
  };
  useEffect(() => {
    if (videoRef.current && webcamStream) videoRef.current.srcObject = webcamStream;
    if (view !== "take" && webcamStream) {
      webcamStream.getTracks().forEach((track) => track.stop());
      setWebcamStream(null);
    }
  }, [webcamStream, view]);

  useEffect(() => {
    if (view !== "take" || remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      submit();
      return;
    }
    const timer = window.setTimeout(() => setRemainingSeconds((value) => value === null ? null : value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [view, remainingSeconds]);

  const availability = (item: Quiz) => {
    const now = new Date();
    if (item.availableDate && now < new Date(item.availableDate)) return "Not available until " + dateText(item.availableDate);
    if (item.untilDate && now > new Date(item.untilDate)) return "Closed";
    return "Available";
  };

  if (!currentUser) return <p>Please sign in to view quizzes.</p>;
  return <div id="wd-quizzes" className="max-w-5xl">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-semibold">Quizzes</h2><p className="text-sm text-neutral-600">Course assessments</p></div>{view === "list" && faculty && <button onClick={create} className="rounded bg-red-600 px-4 py-2 text-white">+ Quiz</button>}</div>
    {error && <p role="alert" className="mb-3 rounded bg-red-50 p-3 text-red-700">{error}</p>}
    {view === "list" && <>
      
      {sorted.length === 0 ? <div className="rounded border border-dashed p-8 text-center text-neutral-600">{faculty ? "No quizzes yet. Click + Quiz to add one." : "There are no published quizzes."}</div> : <div className="divide-y rounded border">{sorted.map(item => <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><button onClick={() => open(item)} className="font-semibold text-blue-700 hover:underline">{item.title}</button><p className="text-sm text-neutral-600">{availability(item)} · Due {dateText(item.dueDate)} · {item.points} pts · {item.questions.length} questions{!faculty && lastScores[item._id] ? " · Score: " + lastScores[item._id].score + "/" + lastScores[item._id].pointsPossible : ""}</p></div><div className="flex flex-wrap items-center gap-2">{faculty ? <div className="relative"><button onClick={() => togglePublish(item)} aria-label={item.published ? "Unpublish quiz" : "Publish quiz"} className="mr-2 text-sm hover:underline">{item.published ? "✅ Published" : "🚫 Unpublished"}</button><button aria-label="Quiz options" onClick={() => setMenuQuizId(menuQuizId === item._id ? "" : item._id)} className="rounded border px-3 py-1">⋮</button>{menuQuizId === item._id && <div className="absolute right-0 z-10 mt-1 min-w-36 rounded border bg-white p-1 shadow"><button onClick={() => edit(item)} className="block w-full px-3 py-2 text-left text-sm hover:bg-neutral-100">Edit</button><button onClick={() => { togglePublish(item); setMenuQuizId(""); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-neutral-100">{item.published ? "Unpublish" : "Publish"}</button><button onClick={() => { setSort("title"); setMenuQuizId(""); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-neutral-100">Sort by name</button><button onClick={() => { setSort("dueDate"); setMenuQuizId(""); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-neutral-100">Sort by due date</button><button onClick={() => { setSort("availableDate"); setMenuQuizId(""); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-neutral-100">Sort by available date</button><button onClick={() => { remove(item._id); setMenuQuizId(""); }} className="block w-full px-3 py-2 text-left text-sm text-red-700 hover:bg-neutral-100">Delete</button></div>}</div> : null}</div></div>)}</div>}
    </>}
    {view === "details" && quiz && <section className="rounded border p-5"><div className="mb-4 flex justify-between"><h3 className="text-xl font-semibold">{quiz.title}</h3><button onClick={() => setView("list")} className="rounded border px-3 py-2">Back</button></div><div className="grid gap-3 sm:grid-cols-2">{[["Quiz Type", quiz.quizType],["Points", String(quiz.points)],["Assignment Group", quiz.assignmentGroup],["Time Limit", quiz.timeLimit + " minutes"],["Due date", dateText(quiz.dueDate)],["Available", dateText(quiz.availableDate)],["Until", dateText(quiz.untilDate)],["Shuffle Answers", quiz.shuffleAnswers ? "Yes" : "No"],["Multiple Attempts", quiz.multipleAttempts ? "Yes" : "No"],["How Many Attempts", String(quiz.allowedAttempts)],["Show Correct Answers", quiz.showCorrectAnswers],["Access Code", quiz.accessCode || "None"],["One Question at a Time", quiz.oneQuestionAtATime ? "Yes" : "No"],["Webcam Required", quiz.webcamRequired ? "Yes" : "No"],["Lock Questions After Answering", quiz.lockQuestionsAfterAnswering ? "Yes" : "No"]].map(([label, value]) => <div key={label}><p className="text-sm text-neutral-500">{label}</p><p>{value}</p></div>)}</div>{faculty ? <div className="mt-5 flex gap-2"><button onClick={() => { setView("preview"); setAnswers({}); setQuestionIndex(0); }} className="rounded border px-4 py-2">Preview</button><button onClick={() => { setView("edit"); setTab("details"); }} className="rounded bg-blue-600 px-4 py-2 text-white">Edit</button></div> : <div className="mt-5"><p className="mb-3 text-sm">Attempts used: {attemptsUsed} / {quiz.multipleAttempts ? quiz.allowedAttempts : 1}</p><button disabled={availability(quiz) !== "Available" || attemptsUsed >= (quiz.multipleAttempts ? quiz.allowedAttempts : 1)} onClick={start} className="rounded bg-red-600 px-4 py-2 text-white disabled:opacity-40">Start Quiz</button>{attempts[0] && <button onClick={() => { setResult(attempts[0]); setView("result"); }} className="ml-2 rounded border px-4 py-2">View Last Grade</button>}</div>}</section>}
    {view === "edit" && quiz && <section className="rounded border p-5"><div className="mb-4 flex gap-4 border-b"><button onClick={() => setTab("details")} className={tab === "details" ? "border-b-2 border-red-600 pb-2 font-semibold" : "pb-2"}>Details</button><button onClick={() => setTab("questions")} className={tab === "questions" ? "border-b-2 border-red-600 pb-2 font-semibold" : "pb-2"}>Questions</button></div>
      {tab === "details" ? <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2">Title<input value={quiz.title} onChange={e => setQuiz({ ...quiz, title: e.target.value })} className="mt-1 block w-full rounded border p-2" /></label>
        <div className="sm:col-span-2"><label className="mb-1 block">Description</label><RichTextEditor label="Description formatting" value={quiz.description} onChange={description => setQuiz({ ...quiz, description })} /></div>
        <label>Quiz Type<select value={quiz.quizType} onChange={e => setQuiz({ ...quiz, quizType: e.target.value })} className="mt-1 block w-full rounded border p-2">{["Graded Quiz","Practice Quiz","Graded Survey","Ungraded Survey"].map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Assignment Group<select value={quiz.assignmentGroup} onChange={e => setQuiz({ ...quiz, assignmentGroup: e.target.value })} className="mt-1 block w-full rounded border p-2">{["Quizzes","Exams","Assignments","Project"].map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Time Limit (minutes)<input type="number" value={quiz.timeLimit} onChange={e => setQuiz({ ...quiz, timeLimit: Number(e.target.value) })} className="mt-1 block w-full rounded border p-2" /></label>
        <label>How Many Attempts<input type="number" min="1" value={quiz.allowedAttempts} onChange={e => setQuiz({ ...quiz, allowedAttempts: Number(e.target.value) })} className="mt-1 block w-full rounded border p-2" /></label>
        <label>Show Correct Answers<select value={quiz.showCorrectAnswers} onChange={e => setQuiz({ ...quiz, showCorrectAnswers: e.target.value })} className="mt-1 block w-full rounded border p-2"><option>After the last attempt</option><option>Immediately</option><option>Never</option></select></label>
        <label>Access Code<input value={quiz.accessCode} onChange={e => setQuiz({ ...quiz, accessCode: e.target.value })} className="mt-1 block w-full rounded border p-2" /></label>
        <label>Due date<input type="datetime-local" value={quiz.dueDate} onChange={e => setQuiz({ ...quiz, dueDate: e.target.value })} className="mt-1 block w-full rounded border p-2" /></label>
        <label>Available date<input type="datetime-local" value={quiz.availableDate} onChange={e => setQuiz({ ...quiz, availableDate: e.target.value })} className="mt-1 block w-full rounded border p-2" /></label>
        <label>Until date<input type="datetime-local" value={quiz.untilDate} onChange={e => setQuiz({ ...quiz, untilDate: e.target.value })} className="mt-1 block w-full rounded border p-2" /></label>
        {([["shuffleAnswers","Shuffle Answers"],["multipleAttempts","Multiple Attempts"],["oneQuestionAtATime","One Question at a Time"],["webcamRequired","Webcam Required"],["lockQuestionsAfterAnswering","Lock Questions After Answering"]] as const).map(([key,label]) => <label key={key} className="flex items-center gap-2"><input type="checkbox" checked={quiz[key]} onChange={e => setQuiz({ ...quiz, [key]: e.target.checked })} />{label}</label>)}
        <p className="sm:col-span-2 font-medium">Points: {points}</p>
      </div> : <div><div className="mb-3 flex justify-between"><h4 className="font-semibold">Questions · {points} points</h4><button onClick={() => { const question = blankQuestion(); setQuiz({ ...quiz, questions: [...quiz.questions, question] }); setQuestionDrafts({ ...questionDrafts, [question._id]: question }); setEditingQuestionIds([...editingQuestionIds, question._id]); setNewQuestionIds([...newQuestionIds, question._id]); }} className="rounded bg-red-600 px-3 py-2 text-white">+ New Question</button></div>
        {quiz.questions.map((q, index) => <div key={q._id} className="mb-4 rounded border p-4">
          <div className="mb-2 flex items-center justify-between"><strong>Question {index + 1} · {q.points} pts</strong><div className="flex gap-3"><button onClick={() => { setQuestionDrafts({ ...questionDrafts, [q._id]: { ...q, choices: [...(q.choices || [])], acceptableAnswers: [...(q.acceptableAnswers || [])] } }); setEditingQuestionIds([...editingQuestionIds, q._id]); }} className="text-sm text-blue-700">Edit</button><button onClick={() => { setQuiz({ ...quiz, questions: quiz.questions.filter(x => x._id !== q._id) }); setEditingQuestionIds(editingQuestionIds.filter(id => id !== q._id)); }} className="text-sm text-red-700">Remove</button></div></div>
          {editingQuestionIds.includes(q._id) && questionDrafts[q._id] ? <div className="grid gap-3 sm:grid-cols-2">
            <label>Question Type<select value={questionDrafts[q._id].type} onChange={e => { const type = e.target.value as QuizQuestion["type"]; setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], type, choices: type === "MULTIPLE_CHOICE" ? ["","","",""] : [], correctAnswer: type === "TRUE_FALSE" ? "true" : "0", acceptableAnswers: [""] } }); }} className="mt-1 block w-full rounded border p-2"><option value="MULTIPLE_CHOICE">Multiple Choice</option><option value="TRUE_FALSE">True/False</option><option value="FILL_BLANK">Fill in a Blank</option></select></label>
            <label>Points<input type="number" min="0" value={questionDrafts[q._id].points} onChange={e => setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], points: Number(e.target.value) } })} className="mt-1 block w-full rounded border p-2" /></label>
            <label className="sm:col-span-2">Title<input value={questionDrafts[q._id].title} onChange={e => setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], title: e.target.value } })} className="mt-1 block w-full rounded border p-2" /></label>
            <div className="sm:col-span-2"><label className="mb-1 block">Question</label><RichTextEditor label="Question formatting" value={questionDrafts[q._id].question} onChange={question => setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], question } })} /></div>
            {questionDrafts[q._id].type === "MULTIPLE_CHOICE" && <div className="sm:col-span-2"><p className="mb-2">Select the correct choice</p>{(questionDrafts[q._id].choices || []).map((choice, i) => <div key={i} className="mb-2 flex gap-2"><input type="radio" name={q._id} checked={questionDrafts[q._id].correctAnswer === String(i)} onChange={() => setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], correctAnswer: String(i) } })} /><input value={choice} onChange={e => { const choices = [...(questionDrafts[q._id].choices || [])]; choices[i] = e.target.value; setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], choices } }); }} className="flex-1 rounded border p-2" placeholder={"Choice " + (i + 1)} /><button onClick={() => setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], choices: (questionDrafts[q._id].choices || []).filter((_, n) => n !== i) } })} className="text-red-700">Remove</button></div>)}<button onClick={() => setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], choices: [...(questionDrafts[q._id].choices || []), ""] } })} className="text-sm text-blue-700">+ Add choice</button></div>}
            {questionDrafts[q._id].type === "TRUE_FALSE" && <label>Correct answer<select value={questionDrafts[q._id].correctAnswer} onChange={e => setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], correctAnswer: e.target.value } })} className="mt-1 block w-full rounded border p-2"><option value="true">True</option><option value="false">False</option></select></label>}
            {questionDrafts[q._id].type === "FILL_BLANK" && <label className="sm:col-span-2">Acceptable answers (one per line)<textarea value={(questionDrafts[q._id].acceptableAnswers || []).join("\n")} onChange={e => setQuestionDrafts({ ...questionDrafts, [q._id]: { ...questionDrafts[q._id], acceptableAnswers: e.target.value.split("\n") } })} className="mt-1 block w-full rounded border p-2" /></label>}
            <div className="sm:col-span-2 flex justify-end gap-2"><button onClick={() => { setQuestionDrafts(Object.fromEntries(Object.entries(questionDrafts).filter(([id]) => id !== q._id))); setEditingQuestionIds(editingQuestionIds.filter(id => id !== q._id)); if (newQuestionIds.includes(q._id)) { setQuiz({ ...quiz, questions: quiz.questions.filter(item => item._id !== q._id) }); setNewQuestionIds(newQuestionIds.filter(id => id !== q._id)); } }} className="rounded border px-3 py-2">Cancel</button><button onClick={() => { const updated = questionDrafts[q._id]; setQuiz({ ...quiz, questions: quiz.questions.map(item => item._id === q._id ? updated : item) }); setQuestionDrafts(Object.fromEntries(Object.entries(questionDrafts).filter(([id]) => id !== q._id))); setEditingQuestionIds(editingQuestionIds.filter(id => id !== q._id)); setNewQuestionIds(newQuestionIds.filter(id => id !== q._id)); }} className="rounded bg-blue-600 px-3 py-2 text-white">Save/Update Question</button></div>
          </div> : <div className="mt-2"><div className="mb-2" dangerouslySetInnerHTML={{ __html: q.question }} />{q.type === "MULTIPLE_CHOICE" && <ol className="list-inside list-[upper-alpha]">{(q.choices || []).map((choice, i) => <li key={i}>{choice}{q.correctAnswer === String(i) ? " ✓" : ""}</li>)}</ol>}{q.type === "TRUE_FALSE" && <p>Correct answer: {q.correctAnswer}</p>}{q.type === "FILL_BLANK" && <p>Accepted answers: {(q.acceptableAnswers || []).join(", ")}</p>}</div>}
        </div>)}</div>}
      <div className="mt-5 flex justify-end gap-2 border-t pt-4"><button onClick={() => setView("list")} className="rounded border px-4 py-2">Cancel</button><button onClick={() => save(false)} className="rounded border px-4 py-2">Save</button><button onClick={() => save(true)} className="rounded bg-red-600 px-4 py-2 text-white">Save and Publish</button></div>
    </section>}
    {(view === "take" || view === "preview") && quiz && <section className="rounded border p-5"><div className="mb-3 flex items-center justify-between"><h3 className="text-xl font-semibold">{quiz.title}</h3>{view === "preview" && faculty && <button onClick={() => { setView("edit"); setTab("questions"); }} className="rounded border px-3 py-2">Edit Quiz</button>}</div>{view === "take" && quiz.webcamRequired && <video ref={videoRef} autoPlay muted playsInline className="mb-4 w-48 rounded border" />}<p className="mb-4 text-sm text-neutral-600">{view === "take" && remainingSeconds !== null ? `Time remaining: ${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, "0")}` : `${quiz.timeLimit} minutes`} · {points} points</p>{quiz.description && <div className="mb-4 rounded bg-neutral-50 p-3" dangerouslySetInnerHTML={{ __html: quiz.description }} />}{quiz.accessCode && !faculty && <label className="mb-4 block">Access Code<input value={accessCode} onChange={e => setAccessCode(e.target.value)} className="mt-1 block rounded border p-2" /></label>}{(quiz.oneQuestionAtATime && (view === "take" || view === "preview") ? quiz.questions.filter((_, index) => index === questionIndex) : quiz.questions).map((q) => <div key={q._id} className="mb-5 border-b pb-4"><p className="font-semibold">{quiz.questions.indexOf(q) + 1}. {q.title} ({q.points} pts)</p><div className="mb-3" dangerouslySetInnerHTML={{ __html: q.question }} />{q.type === "MULTIPLE_CHOICE" && (q.choices || []).map((choice, n) => <label key={n} className="mb-2 flex gap-2"><input type="radio" name={q._id} disabled={quiz.lockQuestionsAfterAnswering && answers[q._id] !== undefined} checked={answers[q._id] === String(n)} onChange={() => setAnswers({ ...answers, [q._id]: String(n) })} />{choice}</label>)}{q.type === "TRUE_FALSE" && ["true","false"].map(v => <label key={v} className="mr-4"><input type="radio" name={q._id} disabled={quiz.lockQuestionsAfterAnswering && answers[q._id] !== undefined} checked={answers[q._id] === v} onChange={() => setAnswers({ ...answers, [q._id]: v })} /> {v}</label>)}{q.type === "FILL_BLANK" && <input value={answers[q._id] || ""} disabled={quiz.lockQuestionsAfterAnswering && answers[q._id] !== undefined} onChange={e => setAnswers({ ...answers, [q._id]: e.target.value })} className="w-full rounded border p-2" />}</div>)}<div className="mb-4 flex justify-between">{quiz.oneQuestionAtATime && (view === "take" || view === "preview") ? <><button disabled={questionIndex === 0} onClick={() => setQuestionIndex(questionIndex - 1)} className="rounded border px-3 py-2 disabled:opacity-40">Previous</button><span>Question {questionIndex + 1} of {quiz.questions.length}</span><button disabled={questionIndex >= quiz.questions.length - 1} onClick={() => setQuestionIndex(questionIndex + 1)} className="rounded border px-3 py-2 disabled:opacity-40">Next</button></> : <span />}</div><div className="flex justify-end gap-2"><button onClick={() => { setRemainingSeconds(null); setView("details"); }} className="rounded border px-4 py-2">Cancel</button><button onClick={faculty ? previewSubmit : submit} className="rounded bg-red-600 px-4 py-2 text-white">{faculty ? "Preview Score" : "Submit Quiz"}</button></div></section>}
    {view === "result" && quiz && result && <section className="rounded border p-5"><h3 className="text-xl font-semibold">Quiz Results</h3><p className="my-3 text-2xl font-bold">{result.score} / {result.pointsPossible}</p>{quiz.questions.map((q,i) => { const a = result.answers.find(x => x.questionId === q._id); const choiceIndex = q.choiceOrder ? q.choiceOrder.indexOf(Number(a?.answer)) : Number(a?.answer); const answerText = q.type === "MULTIPLE_CHOICE" && a?.answer !== "" ? q.choices?.[choiceIndex] || a?.answer : a?.answer; return <div key={q._id} className="mb-3 rounded border p-3"><strong>{i + 1}. {q.title}</strong><p className={a?.correct ? "text-green-700" : "text-red-700"}>{result.showCorrectAnswers ? (a?.correct ? "✓ Correct" : "✗ Incorrect") : "Answer submitted"} · Your answer: {answerText || "No answer"}</p></div>; })}<button onClick={() => setView("details")} className="mt-3 rounded border px-4 py-2">Back to Quiz</button></section>}
  </div>;
}
