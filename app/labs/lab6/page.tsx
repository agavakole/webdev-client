import Connection from "./Connection";
import Todos from "./Todos";
import Users from "./Users";

export default function Lab6() {
  return (
    <div id="wd-lab6">
      <h1 className="mb-4 text-3xl font-semibold">Lab 6: MongoDB and Mongoose</h1>
      <Connection />
      <Todos />
      <Users />
    </div>
  );
}
