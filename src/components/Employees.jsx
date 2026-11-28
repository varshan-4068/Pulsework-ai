import { useState, useEffect } from "react";
import axios from "axios";
import { useForm } from "react-hook-form";

function Employees() {
  const [users, setUsers] = useState([]);
  const [editId, setEditId] = useState(null);

  const { register, handleSubmit, reset } = useForm();

  // GET - Fetch employees
  useEffect(() => {
    axios
      .get("https://jsonplaceholder.typicode.com/users")
      .then((res) => {
        setUsers(res.data);
      })
      .catch((err) => console.log(err));
  }, []);

  // POST - Add employee
  function addEmployee(data) {
    axios
      .post("https://jsonplaceholder.typicode.com/users", data)
      .then((res) => {
        setUsers((prevUsers) => [...prevUsers, res.data]);
        reset();
      })
      .catch((err) => console.log(err));
  }

  // PUT - Update employee
  function updateEmployee(data) {
    const employee = {
      id: editId,
      name: data.name,
      email: data.email,
    };

    axios
      .put(`https://jsonplaceholder.typicode.com/users/${editId}`, employee)
      .then((res) => {
        setUsers((prevUsers) =>
          prevUsers.map((user) =>
            user.id === editId
              ? { ...user, name: res.data.name, email: res.data.email }
              : user
          )
        );

        setEditId(null);
        reset();
      })
      .catch((err) => console.log(err));
  }

  // DELETE - Delete employee
  function deleteEmployee(id) {
    axios
      .delete(`https://jsonplaceholder.typicode.com/users/${id}`)
      .then(() => {
        setUsers((prevUsers) =>
          prevUsers.filter((user) => user.id !== id)
        );
      })
      .catch((err) => console.log(err));
  }

  // Edit employee
  function editEmployee(user) {
    setEditId(user.id);

    reset({
      name: user.name,
      email: user.email,
    });
  }

  // Cancel editing
  function cancelEdit() {
    setEditId(null);
    reset();
  }

  return (
    <div>
      <h1>Employees</h1>

      <h3>{editId !== null ? "Update Employee" : "Add Employee"}</h3>

      <form
        onSubmit={handleSubmit(
          editId !== null ? updateEmployee : addEmployee
        )}
      >
        <input
          type="text"
          placeholder="Enter Name"
          {...register("name")}
        />

        <input
          type="email"
          placeholder="Enter Email"
          {...register("email")}
        />

        {editId !== null ? (
          <>
            <button type="submit">Update</button>
            <button type="button" onClick={cancelEdit}>
              Cancel
            </button>
          </>
        ) : (
          <button type="submit">Add Employee</button>
        )}
      </form>

      <h2>Employee List</h2>

      <table border="1" cellPadding="10" cellSpacing="0">
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.id}</td>
              <td>{user.name}</td>
              <td>{user.email}</td>
              <td>
                <button
                  type="button"
                  onClick={() => editEmployee(user)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => deleteEmployee(user.id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Employees;