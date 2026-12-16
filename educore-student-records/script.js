// =========================================================
// 1. DOMAIN OBJECT CLASSES (OOP Architecture)
// =========================================================

class CourseRecord {
  constructor(code, title, credits, marks) {
    this.code = code.toUpperCase();
    this.title = title;
    this.credits = Number(credits);
    this.marks = Number(marks);
  }

  getGradePoint() {
    if (this.marks >= 90) return 10;
    if (this.marks >= 80) return 9;
    if (this.marks >= 70) return 8;
    if (this.marks >= 60) return 7;
    if (this.marks >= 50) return 6;
    if (this.marks >= 40) return 5;
    return 0;
  }
}

class Student {
  constructor({ rollNo, name, email, department, semester, attendance, courses = [] }) {
    this.rollNo = rollNo.toUpperCase();
    this.name = name;
    this.email = email;
    this.department = department;
    this.semester = Number(semester);
    this.attendance = Number(attendance);
    // Re-hydrate plain objects into CourseRecord instances
    this.courses = courses.map(
      (c) => new CourseRecord(c.code, c.title, c.credits, c.marks)
    );
  }

  addCourse(courseObj) {
    const existingIdx = this.courses.findIndex((c) => c.code === courseObj.code);
    if (existingIdx >= 0) {
      this.courses[existingIdx] = courseObj; // Update if code exists
    } else {
      this.courses.push(courseObj);
    }
  }

  removeCourse(code) {
    this.courses = this.courses.filter((c) => c.code !== code);
  }

  calculateCGPA() {
    if (this.courses.length === 0) return 0;
    const totalCredits = this.courses.reduce((sum, c) => sum + c.credits, 0);
    const weightedSum = this.courses.reduce(
      (sum, c) => sum + c.credits * c.getGradePoint(),
      0
    );
    return Number((weightedSum / totalCredits).toFixed(2));
  }

  getStanding() {
    const cgpa = this.calculateCGPA();
    if (this.attendance < 75 || (this.courses.length > 0 && cgpa < 5.0)) {
      return { label: "At Risk", css: "pill-risk" };
    }
    if (cgpa >= 8.5) {
      return { label: "Honor Roll", css: "pill-honor" };
    }
    return { label: "Good Standing", css: "pill-good" };
  }
}

// =========================================================
// 2. REPOSITORY / MANAGER OBJECT (Encapsulates State & CRUD)
// =========================================================

const StudentRegistry = {
  STORAGE_KEY: "educore_oop_students_v1",
  students: [],

  init() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      this.students = parsed.map((obj) => new Student(obj));
    } else {
      this.seedDemoData();
    }
  },

  save() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.students));
  },

  seedDemoData() {
    this.students = [
      new Student({
        rollNo: "24CS101",
        name: "Aarav Kulkarni",
        email: "aarav.k@college.edu",
        department: "CSE",
        semester: 3,
        attendance: 92,
        courses: [
          { code: "CS201", title: "Object-Oriented Programming", credits: 4, marks: 94 },
          { code: "CS202", title: "Data Structures", credits: 4, marks: 88 },
          { code: "MA201", title: "Discrete Mathematics", credits: 3, marks: 85 }
        ]
      }),
      new Student({
        rollNo: "24AI104",
        name: "Diya Menon",
        email: "diya.m@college.edu",
        department: "AI&DS",
        semester: 3,
        attendance: 96,
        courses: [
          { code: "AI201", title: "Python for Data Science", credits: 4, marks: 96 },
          { code: "CS201", title: "Object-Oriented Programming", credits: 4, marks: 91 }
        ]
      }),
      new Student({
        rollNo: "24EC112",
        name: "Rohan Verma",
        email: "rohan.v@college.edu",
        department: "ECE",
        semester: 5,
        attendance: 68,
        courses: [
          { code: "EC301", title: "Digital Signal Processing", credits: 4, marks: 64 },
          { code: "EC302", title: "Microcontrollers", credits: 3, marks: 72 }
        ]
      }),
      new Student({
        rollNo: "24ME108",
        name: "Sneha Nair",
        email: "sneha.n@college.edu",
        department: "MECH",
        semester: 3,
        attendance: 84,
        courses: [
          { code: "ME201", title: "Thermodynamics", credits: 4, marks: 81 },
          { code: "ME204", title: "Fluid Mechanics", credits: 3, marks: 77 }
        ]
      })
    ];
    this.save();
  },

  findByRollNo(rollNo) {
    return this.students.find((s) => s.rollNo === rollNo.toUpperCase());
  },

  upsertStudent(data, originalRollNo = null) {
    const cleanRoll = data.rollNo.toUpperCase();
    if (originalRollNo) {
      const idx = this.students.findIndex((s) => s.rollNo === originalRollNo);
      if (idx !== -1) {
        const existingCourses = this.students[idx].courses;
        this.students[idx] = new Student({ ...data, courses: existingCourses });
      }
    } else {
      if (this.findByRollNo(cleanRoll)) {
        alert(`Student with Roll No ${cleanRoll} already exists!`);
        return false;
      }
      this.students.push(new Student(data));
    }
    this.save();
    return true;
  },

  deleteStudent(rollNo) {
    this.students = this.students.filter((s) => s.rollNo !== rollNo);
    this.save();
  },

  getAnalytics() {
    const total = this.students.length;
    if (total === 0) return { total: 0, avgGpa: "0.00", honorCount: 0, atRiskCount: 0 };

    const avgGpa = (
      this.students.reduce((sum, s) => sum + s.calculateCGPA(), 0) / total
    ).toFixed(2);

    const honorCount = this.students.filter((s) => s.calculateCGPA() >= 8.5).length;
    const atRiskCount = this.students.filter((s) => s.attendance < 75).length;

    return { total, avgGpa, honorCount, atRiskCount };
  },

  exportCSV() {
    const headers = ["Roll No", "Name", "Email", "Department", "Semester", "CGPA", "Attendance (%)", "Courses Count"];
    const rows = this.students.map((s) => [
      s.rollNo,
      `"${s.name}"`,
      s.email,
      s.department,
      s.semester,
      s.calculateCGPA(),
      s.attendance,
      s.courses.length
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student_records_report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
};

// =========================================================
// 3. UI CONTROLLER OBJECT
// =========================================================

const UI = {
  activeProfileRollNo: null,

  init() {
    this.bindEvents();
    this.render();
  },

  bindEvents() {
    document.getElementById("searchInput").addEventListener("input", () => this.render());
    document.getElementById("deptFilter").addEventListener("change", () => this.render());
    document.getElementById("sortSelect").addEventListener("change", () => this.render());

    document.getElementById("openAddModalBtn").addEventListener("click", () => this.openStudentModal());
    document.getElementById("exportCsvBtn").addEventListener("click", () => StudentRegistry.exportCSV());
    document.getElementById("resetDemoBtn").addEventListener("click", () => {
      if (confirm("Reset all records back to default sample student objects?")) {
        StudentRegistry.seedDemoData();
        this.render();
      }
    });

    document.getElementById("studentForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const editId = document.getElementById("editStudentId").value;
      const payload = {
        rollNo: document.getElementById("fRollNo").value.trim(),
        name: document.getElementById("fName").value.trim(),
        email: document.getElementById("fEmail").value.trim(),
        department: document.getElementById("fDept").value,
        semester: document.getElementById("fSem").value,
        attendance: document.getElementById("fAttendance").value
      };
      if (StudentRegistry.upsertStudent(payload, editId || null)) {
        this.closeModals();
        this.render();
      }
    });

    document.getElementById("courseForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const student = StudentRegistry.findByRollNo(this.activeProfileRollNo);
      if (!student) return;

      const course = new CourseRecord(
        document.getElementById("cCode").value.trim(),
        document.getElementById("cTitle").value.trim(),
        document.getElementById("cCredits").value,
        document.getElementById("cMarks").value
      );
      student.addCourse(course);
      StudentRegistry.save();
      e.target.reset();
      this.openProfileModal(student.rollNo);
      this.render();
    });
  },

  render() {
    // 1. Update KPI Cards
    const stats = StudentRegistry.getAnalytics();
    document.getElementById("kpiTotal").textContent = stats.total;
    document.getElementById("kpiAvgGpa").textContent = stats.avgGpa;
    document.getElementById("kpiHonor").textContent = stats.honorCount;
    document.getElementById("kpiAtRisk").textContent = stats.atRiskCount;

    // 2. Filter & Sort Student Objects
    const q = document.getElementById("searchInput").value.toLowerCase();
    const dept = document.getElementById("deptFilter").value;
    const sortBy = document.getElementById("sortSelect").value;

    let list = StudentRegistry.students.filter((s) => {
      const matchesDept = dept === "ALL" || s.department === dept;
      const matchesQuery =
        s.rollNo.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q);
      return matchesDept && matchesQuery;
    });

    list.sort((a, b) => {
      if (sortBy === "gpa-desc") return b.calculateCGPA() - a.calculateCGPA();
      if (sortBy === "att-asc") return a.attendance - b.attendance;
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      return a.rollNo.localeCompare(b.rollNo);
    });

    // 3. Render Table Rows
    const tbody = document.getElementById("studentTableBody");
    const empty = document.getElementById("emptyState");
    tbody.innerHTML = "";

    if (list.length === 0) {
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");

    list.forEach((student) => {
      const standing = student.getStanding();
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${student.rollNo}</strong></td>
        <td>
          <strong>${student.name}</strong>
          <span class="sub-email">${student.email}</span>
        </td>
        <td>${student.department}</td>
        <td>Sem ${student.semester}</td>
        <td>${student.courses.length} subjects</td>
        <td><strong>${student.calculateCGPA().toFixed(2)}</strong></td>
        <td style="color: ${student.attendance < 75 ? "#f87171" : "inherit"}">
          ${student.attendance}%
        </td>
        <td><span class="pill ${standing.css}">${standing.label}</span></td>
        <td>
          <div class="action-group">
            <button class="act-btn" onclick="UI.openProfileModal('${student.rollNo}')">Courses & GPA</button>
            <button class="act-btn" onclick="UI.openStudentModal('${student.rollNo}')">Edit</button>
            <button class="act-btn act-del" onclick="UI.deleteRecord('${student.rollNo}')">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  },

  openStudentModal(rollNo = null) {
    const form = document.getElementById("studentForm");
    form.reset();
    document.getElementById("editStudentId").value = rollNo || "";

    if (rollNo) {
      const s = StudentRegistry.findByRollNo(rollNo);
      document.getElementById("modalTitle").textContent = `Edit Student (${s.rollNo})`;
      document.getElementById("fRollNo").value = s.rollNo;
      document.getElementById("fRollNo").disabled = true;
      document.getElementById("fName").value = s.name;
      document.getElementById("fEmail").value = s.email;
      document.getElementById("fDept").value = s.department;
      document.getElementById("fSem").value = s.semester;
      document.getElementById("fAttendance").value = s.attendance;
    } else {
      document.getElementById("modalTitle").textContent = "Register New Student";
      document.getElementById("fRollNo").disabled = false;
    }

    document.getElementById("studentModal").classList.remove("hidden");
  },

  openProfileModal(rollNo) {
    const s = StudentRegistry.findByRollNo(rollNo);
    if (!s) return;
    this.activeProfileRollNo = rollNo;

    document.getElementById("pName").textContent = `${s.name} (${s.rollNo})`;
    document.getElementById("pMeta").textContent = `${s.department} • Semester ${s.semester} • ${s.email}`;
    document.getElementById("pGpa").textContent = s.calculateCGPA().toFixed(2);
    document.getElementById("pAtt").textContent = `${s.attendance}%`;
    document.getElementById("pStatus").textContent = s.getStanding().label;

    const cBody = document.getElementById("courseTableBody");
    cBody.innerHTML = "";

    if (s.courses.length === 0) {
      cBody.innerHTML = `<tr><td colspan="6" class="muted">No courses enrolled yet. Add one below.</td></tr>`;
    } else {
      s.courses.forEach((c) => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td><strong>${c.code}</strong></td>
          <td>${c.title}</td>
          <td>${c.credits}</td>
          <td>${c.marks}</td>
          <td><strong>${c.getGradePoint()}</strong></td>
          <td><button class="act-btn act-del" onclick="UI.removeCourse('${s.rollNo}', '${c.code}')">Remove</button></td>
        `;
        cBody.appendChild(row);
      });
    }

    document.getElementById("profileModal").classList.remove("hidden");
  },

  removeCourse(rollNo, code) {
    const s = StudentRegistry.findByRollNo(rollNo);
    if (!s) return;
    s.removeCourse(code);
    StudentRegistry.save();
    this.openProfileModal(rollNo);
    this.render();
  },

  deleteRecord(rollNo) {
    if (confirm(`Delete student object ${rollNo}?`)) {
      StudentRegistry.deleteStudent(rollNo);
      this.render();
    }
  },

  closeModals() {
    document.getElementById("studentModal").classList.add("hidden");
    document.getElementById("profileModal").classList.add("hidden");
  }
};

// Boot Application
StudentRegistry.init();
UI.init();