import Link from "next/link";

export default function Labs() {
  return (
    <div id="wd-labs">
      <h1>Labs</h1>
      <h3>Kole Agava — CS5610-09 Fall 2026</h3>
      <ul>
        <li>
          <Link href="/labs/lab1" id="wd-lab1-link">
            Lab 1: HTML Examples
          </Link>
        </li>
        <li>
          <Link href="/labs/lab2" id="wd-lab2-link">
            Lab 2: CSS Basics
          </Link>
        </li>
        <li>
          <Link href="/labs/lab3" id="wd-lab3-link">
            Lab 3: JavaScript Fundamentals
          </Link>
        </li>

        <li>
          <Link href="/labs/lab4" id="wd-lab4-link">
            Lab 4: Managing Client State
          </Link>
        </li>
        <li>
          <Link href="/labs/lab5" id="wd-lab5-link">
            Lab 5
          </Link>
        </li>
        <li>
          <Link href="/labs/lab6" id="wd-lab6-link">
            Lab 6: MongoDB and Mongoose
          </Link>
        </li>
        <li>
          <Link href="/" id="wd-kambaz-link">
            Kambaz
          </Link>
        </li>
      </ul>
      <a href="https://github.com/agavakole/webdev-client/tree/ch6" id="wd-github">
        Client GitHub repository
      </a>
      <br />
      <a href="https://github.com/agavakole/webdev-server/tree/ch6" id="wd-server-github">
        Server GitHub repository
      </a>
      <br />
      <a href="https://webdev-server-ch6-vs8m.onrender.com" id="wd-server-render">
        Render API root
      </a>
    </div>
  );
}
