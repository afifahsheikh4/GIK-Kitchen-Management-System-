# 🍳 GIKI Shared Kitchen Manager (Hostel Pilot Program)

An automated, data-driven dual-interface application designed to optimize scheduling, ensure clean workspace accountability, and manage utility billing for the shared kitchen spaces at the GIKI hostels. Operating 24/7, the application balances high-demand morning hours with flexible daily slots while enforcing community guidelines automatically.

---

## 📺 Application Walkthrough & Demo
[![Watch the Demo Video](https://img.shields.io/badge/YouTube-Demo_Video-red?style=for-the-badge&logo=youtube)](https://youtu.be/AZq-iY1gmD8)
*Click the badge above to watch the full system interface demo, covering user slot reservation, reporting flows, and the administrative financial matrix.*

---

## 🚀 Key Rules & Project Architecture

*   **24/7 Slot Scheduling Engine:** 
    *   **Breakfast Slots (6:00 AM - 11:00 AM):** Restricted to fixed **30-minute intervals** to maximize student throughput during high-traffic mornings.
    *   **Regular Slots (11:00 AM - 6:00 AM next day):** Dynamic options letting students book either a **30-minute (quick)** or **60-minute (elaborate)** session.
*   **The Accountability Loop:** Students have a strict **5-minute window** to check in. To protect their security deposit, they must verify a clean workspace or flag an active cleanliness issue by submitting photographic proof.
*   **Automatic Disciplinary Action:** Accumulating **2 no-shows yields an automatic 1-week ban** from the kitchen booking network.

---

## 📱 Student Interface Flow

### 1. Secure Authentication & Initialization
Students access the ecosystem using their official university credentials. A smooth loading cycle sets up the dynamic live environment.

<p align="center">
  <img src="assets/Studentlogininterface.jpeg" width="45%" alt="Student Login Screen" />
  <img src="assets/loadingkitchen.jpeg" width="45%" alt="System Loading Stage" />
</p>

### 2. Time Slot Management
The workspace timeline displays past, booked, and available slots. Green slots denote immediately bookable windows tailored to real-time clock cycles.

#### Morning Breakfast Grid (30-Min Intervals)
![Breakfast Booking Matrix](assets/breakfastslots.jpeg)

#### Daily & Late Night Grid (30 / 60 Min Selection)
![Standard Day Booking Matrix](assets/lunchanddinnerslots.jpeg)

---

## ⚙️ Admin Interface Dashboard

The Administrative Suite offers complete macro control over data metrics, capital investment returns, and discipline oversight.

### 1. Financial Capital Tracker & General Operations
Tracks the recovery rate of the initial PKR 10,000,000 (10 Lakh) investment alongside active metrics for net profit, monthly revenue counters, and estimated resource costs.

![Administrative Metrics Console](assets/admininterface.jpeg)

### 2. Attendance & Cleanliness Oversight
Admins review live no-shows, issue structural strikes directly to user accounts, and view reported complaints via uploaded workspace photo feeds.

<p align="center">
  <img src="assets/todaysbookings.jpeg" width="48%" alt="Live Tracking Matrix" />
  <img src="assets/cleanlinessreport.jpeg" width="48%" alt="Cleanliness Reports Feed" />
</p>

### 3. Automated Utility Billing & Variable Configuration
Generates standardized monthly balance sheets per student based on usage minutes and individual gas assessments. Base overhead constants are adjusted dynamically via configuration inputs.

<p align="center">
  <img src="assets/billing.jpeg" width="48%" alt="Automated Billing Engine" />
  <img src="assets/adminsettings.jpeg" width="48%" alt="Dynamic Configuration Engine" />
</p>

---

## 🛠️ Technology Stack & Core Concepts
*   **Architecture:** Dual-role Access Control (Student Dashboard & Administrative Command Suite)
*   **Core Engineering Principles:** Object-Oriented Design, Automated Billing Analytics, Stateful Resource Booking Grids, Image-linked Grievance Processing.
