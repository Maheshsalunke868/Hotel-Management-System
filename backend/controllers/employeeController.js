const Employee = require('../models/Employee');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const { generateEmployeeCode } = require('../utils/codeGenerator');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @desc    Get all employees
// @route   GET /api/employees
// @access  Admin, Manager
const getEmployees = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.status) filter.status = req.query.status;

    const employees = await Employee.find(filter)
      .populate('user', 'name email role phone isActive lastLogin')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Employees fetched', employees);
  } catch (err) {
    next(err);
  }
};

// @desc    Create employee (creates User account + Employee profile)
// @route   POST /api/employees
// @access  Admin, Manager
const createEmployee = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      address,
      department,
      designation,
      salary,
      shift,
      emergencyContact,
    } = req.body;

    if (!name || !email || !password || !role || !department || !designation) {
      return sendError(res, 400, 'Please fill in all required employee fields');
    }

    if (role === 'Customer') {
      return sendError(res, 400, 'Employee role cannot be Customer');
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return sendError(res, 409, 'Email is already registered');
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      phone: phone || '',
      address: address || '',
    });

    const count = await Employee.countDocuments();
    const employee = await Employee.create({
      user: user._id,
      employeeCode: generateEmployeeCode(101 + count + Math.floor(Math.random() * 50)),
      department,
      designation,
      salary: Number(salary) || 25000,
      shift: shift || 'Full-Day (10:00-22:00)',
      emergencyContact: emergencyContact || '',
      address: address || '',
    });

    const populated = await employee.populate('user', 'name email role phone isActive');
    return sendSuccess(res, 201, 'Employee added successfully', populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Update employee & user role/status
// @route   PUT /api/employees/:id
// @access  Admin, Manager
const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return sendError(res, 404, 'Employee not found');

    const { name, phone, role, department, designation, salary, shift, status, emergencyContact, address, isActive } =
      req.body;

    const user = await User.findById(employee.user);
    if (user) {
      if (name !== undefined) user.name = name;
      if (phone !== undefined) user.phone = phone;
      if (role !== undefined && role !== 'Customer') user.role = role;
      if (isActive !== undefined) user.isActive = Boolean(isActive);
      if (address !== undefined) user.address = address;
      await user.save();
    }

    if (department !== undefined) employee.department = department;
    if (designation !== undefined) employee.designation = designation;
    if (salary !== undefined) employee.salary = Number(salary);
    if (shift !== undefined) employee.shift = shift;
    if (status !== undefined) employee.status = status;
    if (emergencyContact !== undefined) employee.emergencyContact = emergencyContact;
    if (address !== undefined) employee.address = address;

    await employee.save();
    const populated = await employee.populate('user', 'name email role phone isActive lastLogin');
    return sendSuccess(res, 200, 'Employee updated successfully', populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete employee
// @route   DELETE /api/employees/:id
// @access  Admin
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return sendError(res, 404, 'Employee not found');

    if (String(employee.user) === String(req.user._id)) {
      return sendError(res, 400, 'You cannot delete your own employee profile');
    }

    await Attendance.deleteMany({ employee: employee._id });
    await User.findByIdAndDelete(employee.user);
    await employee.deleteOne();

    return sendSuccess(res, 200, 'Employee removed successfully');
  } catch (err) {
    next(err);
  }
};

// @desc    Get attendance records (filter by date or employee)
// @route   GET /api/employees/attendance
// @access  Admin, Manager
const getAttendance = async (req, res, next) => {
  try {
    const { date, employeeId } = req.query;
    const filter = {};
    if (date) filter.date = date;
    if (employeeId) filter.employee = employeeId;

    const records = await Attendance.find(filter)
      .populate({
        path: 'employee',
        select: 'employeeCode department designation',
        populate: { path: 'user', select: 'name role' },
      })
      .sort({ date: -1, createdAt: -1 })
      .limit(200);

    return sendSuccess(res, 200, 'Attendance records fetched', records);
  } catch (err) {
    next(err);
  }
};

// @desc    Mark or update employee attendance for a date
// @route   POST /api/employees/attendance
// @access  Admin, Manager
const markAttendance = async (req, res, next) => {
  try {
    const { employeeId, date, status, checkIn, checkOut, notes } = req.body;
    if (!employeeId || !date || !status) {
      return sendError(res, 400, 'Employee, date, and status are required');
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) return sendError(res, 404, 'Employee not found');

    const record = await Attendance.findOneAndUpdate(
      { employee: employee._id, date },
      {
        employee: employee._id,
        user: employee.user,
        date,
        status,
        checkIn: checkIn || '',
        checkOut: checkOut || '',
        notes: notes || '',
        markedBy: req.user._id,
      },
      { upsert: true, new: true, runValidators: true }
    ).populate({
      path: 'employee',
      select: 'employeeCode department designation',
      populate: { path: 'user', select: 'name role' },
    });

    return sendSuccess(res, 200, 'Attendance recorded successfully', record);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getAttendance,
  markAttendance,
};

