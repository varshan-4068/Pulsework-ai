const { get } = require("../routes/employeeRoutes");

let employees = [
    {
        id: 1,
        name: "Patrick jane",
        position: "HR",
    },
    {
        id: 2,
        name: "Jane Smith",
        position: "PR",
    },
];

const getEmployees = (req,res) => {
    res.json(employees);
}

const createEmployees = (req,res) => {
    const {name,position} = req.body;
    const newEmployee = { id:employees.length+1, name, position};
    employees.push(newEmployee);
    res.status(201).json(newEmployee);
}

module.exports = {
    getEmployees,
    createEmployees,
}