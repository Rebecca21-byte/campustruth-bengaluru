/* CampusTruth Bengaluru - Interactive Frontend SPA */

const RATING_LABELS = [
  ["teaching_quality", "Teaching Quality"],
  ["faculty_support", "Faculty Support"],
  ["course_curriculum", "Course Curriculum"],
  ["placements_rating", "Placements"],
  ["infrastructure", "Infrastructure"],
  ["campus_life", "Campus Life"],
  ["hostel_facilities", "Hostel Facilities"],
  ["administration", "Administration"],
  ["value_for_money", "Value for Money"],
  ["overall_experience", "Overall Experience"],
];

const COURSE_CATEGORIES = [
  "Engineering and Technology",
  "Computer Science and IT",
  "Management and MBA",
  "Arts and Humanities",
  "Commerce and Finance",
  "Science",
  "Medical and Healthcare",
  "Law",
  "Design and Architecture",
];

const state = {
  user: null,
  token: localStorage.getItem("ct_token") || "",
  compareIds: JSON.parse(localStorage.getItem("ct_compare_ids") || "[]"),
  universitiesCache: [],
  areasCache: [],
};

function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 3200);
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (state.token) {
    headers["Authorization"] = `Bearer ${state.token}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function campusSvg(color, shortName) {
  const c = esc(color || "#2457C5");
  return `
    <svg viewBox="0 0 400 140" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="g-${esc(shortName)}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#14213D"/>
          <stop offset="100%" stop-color="${c}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="140" fill="url(#g-${esc(shortName)})"/>
      <circle cx="340" cy="28" r="48" fill="rgba(244,185,66,0.16)"/>
      <path d="M0 118 Q100 96 200 112 T400 108 L400 140 L0 140 Z" fill="rgba(255,255,255,0.12)"/>
      <rect x="34" y="62" width="76" height="58" rx="3" fill="rgba(255,255,255,0.16)"/>
      <rect x="122" y="42" width="110" height="78" rx="4" fill="rgba(255,255,255,0.22)"/>
      <polygon points="177,24 114,44 240,44" fill="rgba(244,185,66,0.75)"/>
      <rect x="244" y="68" width="66" height="52" rx="3" fill="rgba(255,255,255,0.14)"/>
      <text x="24" y="34" fill="rgba(255,255,255,0.85)" font-family="Inter,sans-serif" font-size="12" font-weight="700">${esc(shortName)} • BENGALURU</text>
    </svg>
  `;
}

function updateCompareBadge() {
  const badge = document.getElementById("compare-count-badge");
  if (badge) badge.textContent = String(state.compareIds.length);
}

function toggleCompare(id) {
  const numId = Number(id);
  const idx = state.compareIds.indexOf(numId);
  if (idx >= 0) {
    state.compareIds.splice(idx, 1);
    showToast("Removed from comparison list.");
  } else {
    if (state.compareIds.length >= 4) {
      showToast("You can compare up to 4 Bengaluru colleges at once.");
      return;
    }
    state.compareIds.push(numId);
    showToast("Added to comparison list.");
  }
  localStorage.setItem("ct_compare_ids", JSON.stringify(state.compareIds));
  updateCompareBadge();
  renderRoute();
}

function renderNavActions() {
  const el = document.getElementById("nav-actions");
  if (!el) return;
  if (state.user) {
    el.innerHTML = `
      ${state.user.user_category === "admin" ? `<a href="#/admin" class="btn btn-gold btn-sm">Admin</a>` : ""}
      <a href="#/profile" class="btn btn-ghost-light btn-sm">${esc(state.user.display_name.split(" ")[0])} ${state.user.is_verified ? "&#10003;" : ""}</a>
      <button class="btn btn-ghost-light btn-sm" id="logout-btn">Logout</button>
    `;
    document.getElementById("logout-btn").onclick = async () => {
      try { await api("/api/auth/logout", { method: "POST" }); } catch (_) {}
      state.token = "";
      state.user = null;
      localStorage.removeItem("ct_token");
      renderNavActions();
      showToast("Logged out.");
      renderRoute();
    };
  } else {
    el.innerHTML = `<button class="btn btn-gold btn-sm" id="open-auth-btn">Login / Sign Up</button>`;
    document.getElementById("open-auth-btn").onclick = () => openAuthModal("login");
  }
}

function openModal(html) {
  const backdrop = document.getElementById("modal-backdrop");
  const card = document.getElementById("modal-card");
  card.innerHTML = html;
  backdrop.classList.remove("hidden");
  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeModal();
  };
}

function closeModal() {
  document.getElementById("modal-backdrop").classList.add("hidden");
}

function collegeCardHtml(u) {
  const combined = u.ratings?.combined || {};
  const ratingText = combined.overall ? `${combined.overall.toFixed(1)} / 5` : "No reviews yet";
  const inCompare = state.compareIds.includes(u.id);
  const courses = (u.popular_courses || []).slice(0, 3);
  return `
    <article class="card">
      <div class="campus-banner">
        ${campusSvg(u.brand_color, u.short_name)}
        <span class="campus-type-tag">${esc(u.university_type)}</span>
      </div>
      <div class="card-body">
        <div class="college-head">
          <div class="college-logo" style="background:${esc(u.brand_color)}">${esc(u.short_name.slice(0, 5))}</div>
          <div>
            <h3 class="college-title">${esc(u.name)}</h3>
            <div class="college-meta">${esc(u.area)}, Bengaluru &bull; ${esc(u.affiliation)}</div>
          </div>
        </div>
        <div class="rating-row">
          <span class="rating-score"><span class="star">&#9733;</span> ${ratingText}</span>
          <span class="college-meta">${combined.count || 0} verified review${combined.count === 1 ? "" : "s"}</span>
        </div>
        <div class="tag-list">
          ${courses.map((c) => `<span class="tag">${esc(c.degree_type)}: ${esc(c.category.split(" ")[0])}</span>`).join("")}
        </div>
        <div class="college-meta"><strong>Approx. Fees:</strong> ${esc(u.fee_range_label)}</div>
      </div>
      <div class="card-footer">
        <a href="#/college/${esc(u.slug)}" class="btn btn-primary btn-sm">View Details</a>
        <button class="btn ${inCompare ? "btn-gold" : "btn-outline"} btn-sm" onclick="window.__toggleCompare(${u.id})">
          ${inCompare ? "Added &#10003;" : "+ Compare"}
        </button>
      </div>
    </article>
  `;
}

window.__toggleCompare = toggleCompare;

// ---------- Auth Modal ----------

function openAuthModal(mode = "login") {
  const uniOptions = state.universitiesCache
    .map((u) => `<option value="${u.id}">${esc(u.name)}</option>`)
    .join("");

  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h2 style="margin:0;color:var(--navy);">${mode === "login" ? "Login to CampusTruth" : "Create CampusTruth Account"}</h2>
      <button class="btn btn-outline btn-sm" onclick="window.__closeModal()">Close</button>
    </div>
    <div class="tabs">
      <button class="tab-btn ${mode === "login" ? "active" : ""}" onclick="window.__openAuth('login')">Login</button>
      <button class="tab-btn ${mode === "register" ? "active" : ""}" onclick="window.__openAuth('register')">Sign Up</button>
    </div>
    ${
      mode === "login"
        ? `
      <form id="login-form" class="grid-2" style="grid-template-columns:1fr;gap:12px;">
        <div class="field"><label>Email</label><input type="email" id="login-email" required placeholder="you@example.com" /></div>
        <div class="field"><label>Password</label><input type="password" id="login-password" required placeholder="Enter password" /></div>
        <button type="submit" class="btn btn-primary">Login</button>
      </form>
      <div style="margin-top:18px;padding:12px;background:var(--soft-grey);border-radius:10px;">
        <div style="font-size:0.82rem;font-weight:700;margin-bottom:8px;color:var(--navy);">Quick Demo Accounts (Password: CampusTruth@2026)</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button class="btn btn-outline btn-sm" onclick="window.__demoLogin('ananya.rao@student.in')">Student Demo</button>
          <button class="btn btn-outline btn-sm" onclick="window.__demoLogin('karthik.hegde@alumni.in')">Alumni Demo</button>
          <button class="btn btn-outline btn-sm" onclick="window.__demoLogin('meera.nair@parent.in')">Parent Demo</button>
          <button class="btn btn-gold btn-sm" onclick="window.__demoLogin('admin@campustruth.in')">Admin Demo</button>
        </div>
      </div>
    `
        : `
      <form id="register-form" style="display:grid;gap:12px;">
        <div class="grid-2">
          <div class="field"><label>Display Name</label><input type="text" id="reg-name" required placeholder="Your name" /></div>
          <div class="field"><label>I am a</label>
            <select id="reg-cat">
              <option value="student">Current Student</option>
              <option value="alumni">Alumni</option>
              <option value="parent">Parent</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Email</label><input type="email" id="reg-email" required placeholder="you@example.com" /></div>
          <div class="field"><label>Password (min 6 chars)</label><input type="password" id="reg-pw" required minlength="6" /></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Bengaluru College (Optional)</label>
            <select id="reg-college"><option value="">Select college</option>${uniOptions}</select>
          </div>
          <div class="field"><label>Course / Academic Year</label><input type="text" id="reg-course" placeholder="e.g. B.E. CSE, 2nd Year" /></div>
        </div>
        <button type="submit" class="btn btn-primary">Create Account</button>
      </form>
    `
    }
  `);

  if (mode === "login") {
    document.getElementById("login-form").onsubmit = async (e) => {
      e.preventDefault();
      await performLogin(
        document.getElementById("login-email").value,
        document.getElementById("login-password").value
      );
    };
  } else {
    document.getElementById("register-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await api("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            display_name: document.getElementById("reg-name").value,
            user_category: document.getElementById("reg-cat").value,
            email: document.getElementById("reg-email").value,
            password: document.getElementById("reg-pw").value,
            college_id: document.getElementById("reg-college").value || null,
            course_name: document.getElementById("reg-course").value,
          }),
        });
        state.token = res.token;
        state.user = res.user;
        localStorage.setItem("ct_token", res.token);
        closeModal();
        renderNavActions();
        showToast("Account created! Welcome to CampusTruth Bengaluru.");
        renderRoute();
      } catch (err) {
        showToast(err.message);
      }
    };
  }
}

async function performLogin(email, password) {
  try {
    const res = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    state.token = res.token;
    state.user = res.user;
    localStorage.setItem("ct_token", res.token);
    closeModal();
    renderNavActions();
    showToast(`Welcome back, ${res.user.display_name}!`);
    renderRoute();
  } catch (err) {
    showToast(err.message);
  }
}

window.__closeModal = closeModal;
window.__openAuth = openAuthModal;
window.__demoLogin = (email) => performLogin(email, "CampusTruth@2026");

// ---------- Pages ----------

async function renderHome(root) {
  const [uniData, revData, courseData] = await Promise.all([
    api("/api/universities"),
    api("/api/reviews"),
    api("/api/courses"),
  ]);
  const unis = uniData.universities;
  state.universitiesCache = unis;
  state.areasCache = uniData.areas;

  const topRated = [...unis]
    .sort((a, b) => (b.ratings.combined.overall || 0) - (a.ratings.combined.overall || 0))
    .slice(0, 3);

  const mostReviewed = [...unis]
    .sort((a, b) => (b.ratings.combined.count || 0) - (a.ratings.combined.count || 0))
    .slice(0, 3);

  const recommended = [...unis]
    .filter((u) => (u.ratings.combined.recommend_pct || 0) >= 80)
    .slice(0, 3);

  const popularCourses = courseData.courses.slice(0, 6);
  const recentReviews = revData.reviews.slice(0, 4);

  root.innerHTML = `
    <section class="hero">
      <div class="container">
        <div class="hero-badge">&#128205; Exclusively for Bengaluru, Karnataka &bull; Student &amp; Parent Powered</div>
        <h1>Don't Just Choose a College. Know It Before You Join.</h1>
        <p class="hero-sub">
          Honest college reviews, real student experiences and transparent university information. Make smarter education decisions with CampusTruth.
        </p>
        <form class="hero-search-bar" id="hero-search-form">
          <input type="text" id="hero-q" placeholder="Search Bengaluru colleges, universities or courses (e.g. RVCE, CSE, Law)..." />
          <select id="hero-area">
            <option value="">Bengaluru (All Areas)</option>
            ${uniData.areas.map((a) => `<option value="${esc(a)}">${esc(a)}, Bengaluru</option>`).join("")}
          </select>
          <button type="submit" class="btn btn-gold">Search</button>
        </form>
        <div class="hero-cta-row">
          <a href="#/explore" class="btn btn-primary">Explore Colleges</a>
          <a href="#/compare" class="btn btn-ghost-light">Compare Universities</a>
          <a href="#/community" class="btn btn-ghost-light">Ask Students &amp; Parents</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>1. Top-Rated Colleges in Bengaluru</h2>
            <p>Ranked by verified student, alumni, and parent ratings across 10 dimensions.</p>
          </div>
          <a href="#/explore" class="btn btn-outline btn-sm">View All Bengaluru Colleges</a>
        </div>
        <div class="grid-3">${topRated.map(collegeCardHtml).join("")}</div>
      </div>
    </section>

    <section class="section" style="background:#fff;border-top:1px solid var(--border);border-bottom:1px solid var(--border);">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>2. Most Reviewed Universities</h2>
            <p>Institutions with the highest volume of community-verified experiences.</p>
          </div>
          <a href="#/reviews" class="btn btn-outline btn-sm">Read All Reviews</a>
        </div>
        <div class="grid-3">${mostReviewed.map(collegeCardHtml).join("")}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>3. Popular Courses in Bengaluru</h2>
            <p>Explore UG, PG, and Integrated degree programs with transparent fee estimates.</p>
          </div>
          <a href="#/courses" class="btn btn-outline btn-sm">Browse All Courses</a>
        </div>
        <div class="grid-3">
          ${popularCourses
            .map(
              (c) => `
            <div class="card">
              <div class="card-body">
                <div class="tag-list">
                  <span class="tag">${esc(c.level)}</span>
                  <span class="tag">${esc(c.category)}</span>
                </div>
                <h3 class="college-title">${esc(c.name)}</h3>
                <div class="college-meta">${esc(c.university_name)} &bull; ${esc(c.university_area)}</div>
                <div class="college-meta">Duration: <strong>${esc(c.duration)}</strong> &bull; Approx. ₹${Number(c.annual_tuition_fee || 0).toLocaleString("en-IN")}/yr</div>
              </div>
              <div class="card-footer">
                <a href="#/college/${esc(c.university_slug)}" class="btn btn-outline btn-sm">View College</a>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section" style="background:#fff;border-top:1px solid var(--border);border-bottom:1px solid var(--border);">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>4. Colleges Students Recommend</h2>
            <p>High student &amp; parent recommendation rates based on real campus experiences.</p>
          </div>
        </div>
        <div class="grid-3">${recommended.map(collegeCardHtml).join("")}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>5. Recently Submitted Reviews</h2>
            <p>Honest pros, cons, and parent perspectives from Bengaluru campuses.</p>
          </div>
          <a href="#/reviews" class="btn btn-outline btn-sm">Explore All Reviews</a>
        </div>
        <div class="grid-2">
          ${recentReviews
            .map(
              (r) => `
            <div class="review-card">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <strong>${esc(r.university_name)}</strong>
                <span class="rating-score"><span class="star">&#9733;</span> ${r.overall_experience}/5</span>
              </div>
              <div class="college-meta" style="margin-bottom:8px;">
                By <strong>${esc(r.display_name)}</strong> (${esc(r.reviewer_role)})
                ${r.user_verified ? `<span class="tag tag-verified">Verified</span>` : ""}
                &bull; ${esc(r.course_studied)}
              </div>
              <div style="font-weight:600;color:var(--navy);margin-bottom:4px;">"${esc(r.title)}"</div>
              <p style="margin:0 0 10px;font-size:0.9rem;">${esc(r.written_review.slice(0, 170))}...</p>
              <a href="#/college/${esc(r.university_slug)}" class="btn btn-outline btn-sm">Read Full Review</a>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="section" style="background:var(--navy);color:var(--white);">
      <div class="container">
        <div class="grid-2" style="align-items:center;">
          <div>
            <h2 style="margin:0 0 10px;">6. Compare Bengaluru Universities Side-by-Side</h2>
            <p style="color:#CBD5E1;margin:0 0 18px;">
              Compare up to 4 Bengaluru colleges simultaneously across fees, placements, faculty support, infrastructure, hostel facilities, and separate student vs. parent satisfaction.
            </p>
            <a href="#/compare" class="btn btn-gold">Launch Comparison Tool</a>
          </div>
          <div style="background:rgba(255,255,255,0.08);padding:20px;border-radius:12px;border:1px solid rgba(255,255,255,0.16);">
            <h3 style="margin:0 0 12px;color:var(--gold);">7. Why Students Trust CampusTruth</h3>
            <ul style="margin:0;padding-left:18px;color:#E2E8F0;display:grid;gap:8px;">
              <li><strong>Bengaluru-Only Focus:</strong> Deep, verified coverage of Bengaluru campuses only.</li>
              <li><strong>Separate Student &amp; Parent Ratings:</strong> See academic life and safety/ROI perspectives separately.</li>
              <li><strong>No Fabricated Stats:</strong> Official published fees &amp; placements clearly separated from student-reported estimates.</li>
              <li><strong>Moderated Community:</strong> Suspicious spam and unverified claims are flagged before publication.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById("hero-search-form").onsubmit = (e) => {
    e.preventDefault();
    const q = encodeURIComponent(document.getElementById("hero-q").value.trim());
    const area = encodeURIComponent(document.getElementById("hero-area").value);
    location.hash = `#/explore?q=${q}&area=${area}`;
  };
}

async function renderExplore(root, queryParams) {
  const initialQ = queryParams.get("q") || "";
  const initialArea = queryParams.get("area") || "";

  const data = await api("/api/universities");
  state.universitiesCache = data.universities;
  state.areasCache = data.areas;

  root.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h1>Explore Bengaluru Colleges &amp; Universities</h1>
            <p>Showing institutions physically located in Bengaluru, Karnataka, India.</p>
          </div>
          <a href="#/compare" class="btn btn-primary">Compare Selected (${state.compareIds.length}/4)</a>
        </div>

        <div class="filter-panel">
          <div class="field"><label>Search Name or Course</label><input type="text" id="f-q" value="${esc(initialQ)}" placeholder="e.g. RVCE, Law, B.Com..." /></div>
          <div class="field"><label>Area in Bengaluru</label>
            <select id="f-area">
              <option value="">All Bengaluru Areas</option>
              ${data.areas.map((a) => `<option value="${esc(a)}" ${a === initialArea ? "selected" : ""}>${esc(a)}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label>Institution Type</label>
            <select id="f-type">
              <option value="">All Types</option>
              <option value="Government">Government</option>
              <option value="Private">Private</option>
              <option value="Deemed University">Deemed University</option>
              <option value="Autonomous">Autonomous</option>
            </select>
          </div>
          <div class="field"><label>Degree Level</label>
            <select id="f-level">
              <option value="">UG &amp; PG (All)</option>
              <option value="UG">UG</option>
              <option value="PG">PG</option>
              <option value="Integrated">Integrated</option>
            </select>
          </div>
          <div class="field"><label>Course Category</label>
            <select id="f-cat">
              <option value="">All Categories</option>
              ${COURSE_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label>Max Annual Fee (₹)</label>
            <select id="f-fee">
              <option value="">Any Fee Range</option>
              <option value="120000">Up to ₹1.2L / yr</option>
              <option value="250000">Up to ₹2.5L / yr</option>
              <option value="400000">Up to ₹4.0L / yr</option>
            </select>
          </div>
          <div class="field"><label>Min Overall Rating</label>
            <select id="f-rating">
              <option value="">Any Rating</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="4.0">4.0+ Stars</option>
              <option value="3.5">3.5+ Stars</option>
            </select>
          </div>
          <div class="field"><label>Min Placement Rating</label>
            <select id="f-placement">
              <option value="">Any Placement Rating</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="4.0">4.0+ Stars</option>
              <option value="3.5">3.5+ Stars</option>
            </select>
          </div>
        </div>

        <div id="explore-results" class="grid-3"></div>
      </div>
    </section>
  `;

  async function applyFilters() {
    const params = new URLSearchParams();
    const q = document.getElementById("f-q").value.trim();
    const area = document.getElementById("f-area").value;
    const type = document.getElementById("f-type").value;
    const level = document.getElementById("f-level").value;
    const cat = document.getElementById("f-cat").value;
    const fee = document.getElementById("f-fee").value;
    const rating = document.getElementById("f-rating").value;
    const placement = document.getElementById("f-placement").value;
    if (q) params.set("q", q);
    if (area) params.set("area", area);
    if (type) params.set("type", type);
    if (level) params.set("level", level);
    if (cat) params.set("category", cat);
    if (fee) params.set("max_fee", fee);
    if (rating) params.set("min_rating", rating);
    if (placement) params.set("min_placement", placement);

    const res = await api(`/api/universities?${params.toString()}`);
    const container = document.getElementById("explore-results");
    if (!res.universities.length) {
      container.innerHTML = `<div class="stat-box" style="grid-column:1/-1;">No Bengaluru colleges matched these filters. Try broadening your criteria.</div>`;
      return;
    }
    container.innerHTML = res.universities.map(collegeCardHtml).join("");
  }

  ["f-q", "f-area", "f-type", "f-level", "f-cat", "f-fee", "f-rating", "f-placement"].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener(id === "f-q" ? "input" : "change", applyFilters);
  });

  await applyFilters();
}

async function renderCollegeDetail(root, slug) {
  const { university: u } = await api(`/api/universities/${encodeURIComponent(slug)}`);
  const ratings = u.ratings;
  const inCompare = state.compareIds.includes(u.id);

  const groupedCourses = {};
  for (const cat of COURSE_CATEGORIES) groupedCourses[cat] = [];
  for (const c of u.courses) {
    if (!groupedCourses[c.category]) groupedCourses[c.category] = [];
    groupedCourses[c.category].push(c);
  }

  const combinedCats = ratings.combined.categories || {};

  root.innerHTML = `
    <section class="hero" style="padding:36px 0;">
      <div class="container">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;">
          <div>
            <div class="hero-badge">${esc(u.university_type)} &bull; ${esc(u.area)}, Bengaluru</div>
            <h1 style="margin:0 0 8px;font-size:2rem;">${esc(u.name)}</h1>
            <p style="margin:0;color:#CBD5E1;">${esc(u.affiliation)} &bull; Est. ${u.established_year} &bull; ${esc(u.accreditation)}</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-gold" id="write-review-btn">Write a Review</button>
            <button class="btn btn-ghost-light" onclick="window.__toggleCompare(${u.id})">
              ${inCompare ? "In Comparison &#10003;" : "+ Add to Compare"}
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="tabs" id="profile-tabs">
          <button class="tab-btn active" data-tab="overview">Overview</button>
          <button class="tab-btn" data-tab="courses">Courses Offered (${u.courses.length})</button>
          <button class="tab-btn" data-tab="fees">Fee Structure</button>
          <button class="tab-btn" data-tab="placements">Placements</button>
          <button class="tab-btn" data-tab="reviews">Student &amp; Parent Reviews (${u.reviews.length})</button>
        </div>

        <div id="tab-overview" class="tab-pane">
          <div class="grid-2">
            <div class="stat-box">
              <h3 style="margin-top:0;color:var(--navy);">About ${esc(u.short_name)}</h3>
              <p>${esc(u.intro)}</p>
              <p><strong>Key Departments:</strong> ${esc(u.departments || "Multi-disciplinary")}</p>
              <p><strong>Faculty &amp; Teaching Quality:</strong> ${esc(u.faculty_highlights || "Experienced academic faculty.")}</p>
              <p><strong>Address:</strong> ${esc(u.address)}</p>
              <p><strong>Official Website:</strong> <a href="${esc(u.official_website)}" target="_blank" rel="noopener">${esc(u.official_website)}</a></p>
              <p><strong>Contact:</strong> ${esc(u.contact_email)} &bull; ${esc(u.contact_phone)}</p>
              <p class="college-meta">Last verified on ${esc(u.last_verified_at)} &bull; <button class="btn btn-outline btn-sm" id="report-uni-btn">Report Incorrect Info</button></p>
            </div>
            <div class="stat-box">
              <div class="campus-banner" style="height:180px;border-radius:10px;margin-bottom:14px;">
                ${campusSvg(u.brand_color, u.short_name)}
              </div>
              <div class="rating-split-grid" style="margin-bottom:0;">
                <div>
                  <h4>Combined</h4>
                  <div class="stat-big">${ratings.combined.overall ? ratings.combined.overall.toFixed(1) : "N/A"}</div>
                  <div class="college-meta">${ratings.combined.count} reviews</div>
                </div>
                <div>
                  <h4>Students &amp; Alumni</h4>
                  <div class="stat-big">${ratings.student.overall ? ratings.student.overall.toFixed(1) : "N/A"}</div>
                  <div class="college-meta">${ratings.student.count} reviews</div>
                </div>
                <div>
                  <h4>Parents</h4>
                  <div class="stat-big">${ratings.parent.overall ? ratings.parent.overall.toFixed(1) : "N/A"}</div>
                  <div class="college-meta">${ratings.parent.count} reviews</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div id="tab-courses" class="tab-pane hidden">
          ${Object.entries(groupedCourses)
            .filter(([, list]) => list.length > 0)
            .map(
              ([cat, list]) => `
            <div style="margin-bottom:24px;">
              <h3 style="color:var(--navy);margin-bottom:10px;">${esc(cat)}</h3>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Course</th><th>Level &amp; Degree</th><th>Duration</th>
                      <th>Eligibility &amp; Admission</th><th>Annual / Total Est. Fee</th><th>Specializations</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${list
                      .map(
                        (c) => `
                      <tr>
                        <td><strong>${esc(c.name)}</strong></td>
                        <td>${esc(c.level)} &bull; ${esc(c.degree_type)}</td>
                        <td>${esc(c.duration)}</td>
                        <td><div>${esc(c.eligibility)}</div><small class="college-meta">${esc(c.admission_process)}</small></td>
                        <td>
                          ₹${Number(c.annual_tuition_fee || 0).toLocaleString("en-IN")}/yr<br/>
                          <small class="college-meta">Total est: ₹${Number(c.total_estimated_fee || 0).toLocaleString("en-IN")}</small><br/>
                          <span class="tag ${c.fee_source_type === "official" ? "tag-official" : "tag-reported"}">${c.fee_source_type === "official" ? "Official" : "Student-Reported"}</span>
                        </td>
                        <td>${esc(c.specializations || "General")}</td>
                      </tr>
                    `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            </div>
          `
            )
            .join("")}
        </div>

        <div id="tab-fees" class="tab-pane hidden">
          <div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <p style="margin:0;color:var(--muted);">We clearly separate <strong>Official Published Fees</strong> from <strong>Student-Reported Estimates</strong>.</p>
            <button class="btn btn-outline btn-sm" id="report-fee-btn">Report Outdated Fee</button>
          </div>
          ${u.fee_structures
            .map(
              (f) => `
            <div class="stat-box" style="margin-bottom:16px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
                <h3 style="margin:0;color:var(--navy);">${esc(f.program_group)}</h3>
                <div>
                  <span class="tag ${f.source_type === "official" ? "tag-official" : "tag-reported"}">
                    ${f.source_type === "official" ? "Official Published Fee" : "Student-Reported Estimate"}
                  </span>
                  <span class="college-meta" style="margin-left:8px;">Updated: ${esc(f.last_updated)}</span>
                </div>
              </div>
              <div class="grid-3">
                <div><strong>Tuition Fee:</strong><br/>${esc(f.tuition_fee)}</div>
                <div><strong>Admission Fee:</strong><br/>${esc(f.admission_fee)}</div>
                <div><strong>Examination Fee:</strong><br/>${esc(f.exam_fee)}</div>
                <div><strong>Hostel &amp; Mess:</strong><br/>${esc(f.hostel_fee)}</div>
                <div><strong>Transportation:</strong><br/>${esc(f.transport_fee)}</div>
                <div><strong>Other Expenses:</strong><br/>${esc(f.other_expenses)}</div>
              </div>
              <div style="margin-top:10px;font-size:0.84rem;">
                Official Source: <a href="${esc(f.source_url)}" target="_blank" rel="noopener">${esc(f.source_url)}</a>
              </div>
            </div>
          `
            )
            .join("")}
        </div>

        <div id="tab-placements" class="tab-pane hidden">
          ${
            u.placement
              ? `
            <div class="stat-box">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
                <h3 style="margin:0;color:var(--navy);">Placements &amp; Career Outcomes</h3>
                <span class="tag ${u.placement.is_verified ? "tag-official" : "tag-reported"}">
                  ${u.placement.is_verified ? "Verified / Published Data" : "Student-Reported / Not Centrally Audited"}
                </span>
              </div>
              <div class="grid-3" style="margin-bottom:16px;">
                <div><strong>Placement Rate:</strong><br/>${u.placement.placement_percentage != null ? u.placement.placement_percentage + "%" : "Not officially published"}</div>
                <div><strong>Average Package:</strong><br/>${esc(u.placement.average_package || "Not officially published")}</div>
                <div><strong>Highest Package:</strong><br/>${esc(u.placement.highest_package || "Not officially published")}</div>
              </div>
              <p><strong>Top Recruiting Companies:</strong> ${esc(u.placement.top_recruiters)}</p>
              <p><strong>Internship Opportunities:</strong> ${esc(u.placement.internship_notes)}</p>
              <p><strong>Student Placement Experiences:</strong> ${esc(u.placement.student_experience_summary)}</p>
              <div class="college-meta">Source: <a href="${esc(u.placement.source_url)}" target="_blank" rel="noopener">${esc(u.placement.source_url)}</a> &bull; Updated ${esc(u.placement.last_updated)}</div>
            </div>
          `
              : `<div class="stat-box">Placement details not yet added.</div>`
          }
        </div>

        <div id="tab-reviews" class="tab-pane hidden">
          <div class="rating-split-grid">
            <div class="stat-box">
              <h4>Combined Rating</h4>
              <div class="stat-big">${ratings.combined.overall ? ratings.combined.overall.toFixed(1) : "N/A"} / 5</div>
              <div class="college-meta">${ratings.combined.recommend_pct != null ? ratings.combined.recommend_pct + "% recommend" : "No reviews yet"}</div>
            </div>
            <div class="stat-box">
              <h4>Student &amp; Alumni Rating</h4>
              <div class="stat-big">${ratings.student.overall ? ratings.student.overall.toFixed(1) : "N/A"} / 5</div>
              <div class="college-meta">${ratings.student.count} student/alumni reviews</div>
            </div>
            <div class="stat-box">
              <h4>Parent Rating</h4>
              <div class="stat-big">${ratings.parent.overall ? ratings.parent.overall.toFixed(1) : "N/A"} / 5</div>
              <div class="college-meta">${ratings.parent.count} parent reviews</div>
            </div>
          </div>

          <div class="stat-box" style="margin-bottom:20px;">
            <h3 style="margin-top:0;color:var(--navy);">10-Category Rating Breakdown</h3>
            <div class="category-bars">
              ${RATING_LABELS.map(([key, label]) => {
                const val = combinedCats[key] || 0;
                return `
                  <div>
                    <div class="bar-item-head"><span>${label}</span><span>${val ? val.toFixed(1) : "—"} / 5</span></div>
                    <div class="bar-track"><div class="bar-fill" style="width:${(val / 5) * 100}%"></div></div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <div id="uni-reviews-list">
            ${
              u.reviews.length
                ? u.reviews
                    .map(
                      (r) => `
                <div class="review-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <div>
                      <strong>${esc(r.display_name)}</strong>
                      <span class="tag">${esc(r.reviewer_role)}</span>
                      ${r.user_verified ? `<span class="tag tag-verified">Verified Reviewer</span>` : ""}
                      <span class="college-meta"> &bull; ${esc(r.course_studied)} &bull; ${esc(r.academic_or_grad_year)}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="tag ${r.recommends ? "tag-official" : "tag-reported"}">${r.recommends ? "Recommends" : "Does Not Recommend"}</span>
                      <span class="rating-score"><span class="star">&#9733;</span> ${r.overall_experience}/5</span>
                    </div>
                  </div>
                  <h4 style="margin:10px 0 6px;color:var(--navy);">${esc(r.title)}</h4>
                  <p style="margin:0;">${esc(r.written_review)}</p>
                  <div class="pros-cons">
                    <div class="pros-box"><strong>Pros:</strong> ${esc(r.pros)}</div>
                    <div class="cons-box"><strong>Cons:</strong> ${esc(r.cons)}</div>
                  </div>
                  ${r.parent_perspective ? `<div class="parent-callout"><strong>Parent Perspective:</strong> ${esc(r.parent_perspective)}</div>` : ""}
                  <div style="margin-top:10px;text-align:right;">
                    <button class="btn btn-outline btn-sm" onclick="window.__openReport('review', ${r.id})">Report Review</button>
                  </div>
                </div>
              `
                    )
                    .join("")
                : `<div class="stat-box">No approved reviews yet. Be the first to share your honest experience!</div>`
            }
          </div>
        </div>
      </div>
    </section>
  `;

  // Tab switching
  const tabBtns = document.querySelectorAll("#profile-tabs .tab-btn");
  tabBtns.forEach((btn) => {
    btn.onclick = () => {
      tabBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".tab-pane").forEach((p) => p.classList.add("hidden"));
      document.getElementById(`tab-${btn.dataset.tab}`).classList.remove("hidden");
    };
  });

  document.getElementById("write-review-btn").onclick = () => openWriteReviewModal(u);
  document.getElementById("report-uni-btn").onclick = () => openReportModal("university_info", u.id);
  document.getElementById("report-fee-btn").onclick = () => openReportModal("fee_info", u.id);
}

function openWriteReviewModal(u) {
  if (!state.user) {
    showToast("Please log in as a student, alumni, or parent to submit a review.");
    openAuthModal("login");
    return;
  }

  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h2 style="margin:0;color:var(--navy);">Review ${esc(u.short_name)}</h2>
      <button class="btn btn-outline btn-sm" onclick="window.__closeModal()">Close</button>
    </div>
    <form id="review-submit-form" style="display:grid;gap:12px;">
      <div class="grid-2">
        <div class="field"><label>Course Studied</label><input type="text" id="rev-course" required placeholder="e.g. B.E. Computer Science" /></div>
        <div class="field"><label>Graduation / Academic Year</label><input type="text" id="rev-year" required placeholder="e.g. Class of 2025 or 2nd Year" /></div>
      </div>
      <div class="field"><label>Review Headline</label><input type="text" id="rev-title" required placeholder="Summarize your experience in one line" /></div>
      <div class="field"><label>Detailed Experience</label><textarea id="rev-body" rows="3" required placeholder="Share honest details about academics, campus culture, hostels, and fees (min 25 chars)..."></textarea></div>
      <div class="grid-2">
        <div class="field"><label>Pros</label><textarea id="rev-pros" rows="2" required placeholder="What works well?"></textarea></div>
        <div class="field"><label>Cons</label><textarea id="rev-cons" rows="2" required placeholder="What could be better?"></textarea></div>
      </div>
      ${
        state.user.user_category === "parent"
          ? `<div class="field"><label>Parent Perspective (Safety, ROI, Hostel, Communication)</label><textarea id="rev-parent" rows="2" placeholder="Share your perspective as a parent..."></textarea></div>`
          : ""
      }
      <div class="field">
        <label>Would you recommend this college?</label>
        <select id="rev-rec">
          <option value="1">Yes, I recommend this college</option>
          <option value="0">No, I do not recommend</option>
        </select>
      </div>
      <div style="background:var(--soft-grey);padding:12px;border-radius:10px;">
        <div style="font-weight:700;font-size:0.86rem;margin-bottom:8px;color:var(--navy);">Rate All 10 Categories (1 = Poor, 5 = Excellent)</div>
        <div class="grid-2" style="gap:8px;">
          ${RATING_LABELS.map(
            ([key, label]) => `
            <div class="field" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <label style="margin:0;">${label}</label>
              <select id="rate-${key}" style="width:70px;">
                <option value="5">5</option>
                <option value="4" selected>4</option>
                <option value="3">3</option>
                <option value="2">2</option>
                <option value="1">1</option>
              </select>
            </div>
          `
          ).join("")}
        </div>
      </div>
      <button type="submit" class="btn btn-primary">Submit Review</button>
    </form>
  `);

  document.getElementById("review-submit-form").onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      university_id: u.id,
      course_studied: document.getElementById("rev-course").value,
      academic_or_grad_year: document.getElementById("rev-year").value,
      title: document.getElementById("rev-title").value,
      written_review: document.getElementById("rev-body").value,
      pros: document.getElementById("rev-pros").value,
      cons: document.getElementById("rev-cons").value,
      parent_perspective: document.getElementById("rev-parent")?.value || "",
      recommends: document.getElementById("rev-rec").value === "1",
    };
    for (const [key] of RATING_LABELS) {
      payload[key] = Number(document.getElementById(`rate-${key}`).value);
    }
    try {
      const res = await api("/api/reviews", { method: "POST", body: JSON.stringify(payload) });
      closeModal();
      showToast(res.message);
      renderRoute();
    } catch (err) {
      showToast(err.message);
    }
  };
}

function openReportModal(targetType, targetId) {
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h2 style="margin:0;color:var(--navy);">Report Incorrect or Abusive Content</h2>
      <button class="btn btn-outline btn-sm" onclick="window.__closeModal()">Close</button>
    </div>
    <form id="report-form" style="display:grid;gap:12px;">
      <div class="field"><label>Reason</label>
        <select id="rep-reason">
          <option value="Incorrect fee or placement data">Incorrect fee or placement data</option>
          <option value="Spam or promotional content">Spam or promotional content</option>
          <option value="Abusive or fake review">Abusive or fake review</option>
          <option value="Outdated university information">Outdated university information</option>
        </select>
      </div>
      <div class="field"><label>Details (Optional)</label><textarea id="rep-details" rows="3" placeholder="Provide specific details to help our moderators verify..."></textarea></div>
      <button type="submit" class="btn btn-primary">Submit Report</button>
    </form>
  `);

  document.getElementById("report-form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api("/api/reports", {
        method: "POST",
        body: JSON.stringify({
          target_type: targetType,
          target_id: targetId,
          reason: document.getElementById("rep-reason").value,
          details: document.getElementById("rep-details").value,
        }),
      });
      closeModal();
      showToast("Report submitted. Thank you for keeping CampusTruth accurate.");
    } catch (err) {
      showToast(err.message);
    }
  };
}
window.__openReport = openReportModal;

// ---------- Compare Page ----------

async function renderCompare(root) {
  const allData = await api("/api/universities");
  state.universitiesCache = allData.universities;

  if (state.compareIds.length === 0 && allData.universities.length >= 2) {
    state.compareIds = [allData.universities[0].id, allData.universities[1].id];
    localStorage.setItem("ct_compare_ids", JSON.stringify(state.compareIds));
    updateCompareBadge();
  }

  const cmpData = state.compareIds.length
    ? await api(`/api/compare?ids=${state.compareIds.join(",")}`)
    : { universities: [] };

  const selected = cmpData.universities;

  root.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h1>Compare Bengaluru Colleges (Up to 4)</h1>
            <p>Objective side-by-side comparison of fees, placements, ratings, and student vs. parent satisfaction.</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <select id="add-compare-select" style="padding:9px 12px;border-radius:9px;border:1px solid var(--border);">
              <option value="">+ Add Bengaluru college to compare...</option>
              ${allData.universities
                .filter((u) => !state.compareIds.includes(u.id))
                .map((u) => `<option value="${u.id}">${esc(u.name)}</option>`)
                .join("")}
            </select>
          </div>
        </div>

        ${
          selected.length === 0
            ? `<div class="stat-box">Select up to 4 Bengaluru colleges above or from the Explore page to compare them side-by-side.</div>`
            : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style="width:200px;">Comparison Criteria</th>
                  ${selected
                    .map(
                      (u) => `
                    <th>
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                        <a href="#/college/${esc(u.slug)}">${esc(u.name)}</a>
                        <button class="btn btn-outline btn-sm" onclick="window.__toggleCompare(${u.id})">&times;</button>
                      </div>
                    </th>
                  `
                    )
                    .join("")}
                </tr>
              </thead>
              <tbody>
                <tr><td><strong>Location (Bengaluru)</strong></td>${selected.map((u) => `<td>${esc(u.area)}, Bengaluru</td>`).join("")}</tr>
                <tr><td><strong>Institution Type</strong></td>${selected.map((u) => `<td>${esc(u.university_type)} (Est. ${u.established_year})</td>`).join("")}</tr>
                <tr><td><strong>Overall Rating</strong></td>${selected.map((u) => `<td><strong>${u.ratings.combined.overall ? u.ratings.combined.overall.toFixed(1) + " / 5" : "N/A"}</strong> (${u.ratings.combined.count} reviews)</td>`).join("")}</tr>
                <tr><td><strong>Student Satisfaction</strong></td>${selected.map((u) => `<td>${u.ratings.student.overall ? u.ratings.student.overall.toFixed(1) + " / 5" : "N/A"} (${u.ratings.student.count})</td>`).join("")}</tr>
                <tr><td><strong>Parent Satisfaction</strong></td>${selected.map((u) => `<td>${u.ratings.parent.overall ? u.ratings.parent.overall.toFixed(1) + " / 5" : "N/A"} (${u.ratings.parent.count})</td>`).join("")}</tr>
                <tr><td><strong>Course Availability</strong></td>${selected.map((u) => `<td>${u.courses_count} listed programs<br/><small class="college-meta">${esc(u.course_categories.join(", "))}</small></td>`).join("")}</tr>
                <tr><td><strong>Course Fees (Approx.)</strong></td>${selected.map((u) => `<td>${esc(u.fee_range_label)}</td>`).join("")}</tr>
                <tr><td><strong>Placement Statistics</strong></td>${selected
                  .map((u) => {
                    const p = u.placement;
                    if (!p) return `<td>Not listed</td>`;
                    return `<td>${p.placement_percentage ? p.placement_percentage + "% placed<br/>" : ""}${esc(p.average_package || "Not officially published")}<br/><span class="tag ${p.is_verified ? "tag-official" : "tag-reported"}">${p.is_verified ? "Verified" : "Student-Reported"}</span></td>`;
                  })
                  .join("")}</tr>
                <tr><td><strong>Faculty Quality</strong></td>${selected.map((u) => `<td>${u.ratings.combined.categories.teaching_quality ? u.ratings.combined.categories.teaching_quality.toFixed(1) + " / 5" : "—"}</td>`).join("")}</tr>
                <tr><td><strong>Infrastructure</strong></td>${selected.map((u) => `<td>${u.ratings.combined.categories.infrastructure ? u.ratings.combined.categories.infrastructure.toFixed(1) + " / 5" : "—"}</td>`).join("")}</tr>
                <tr><td><strong>Hostel Facilities</strong></td>${selected.map((u) => `<td>${u.ratings.combined.categories.hostel_facilities ? u.ratings.combined.categories.hostel_facilities.toFixed(1) + " / 5" : "—"}</td>`).join("")}</tr>
              </tbody>
            </table>
          </div>
          <p class="college-meta" style="margin-top:12px;">CampusTruth highlights factual differences neutrally without declaring a single "best" college, so students and parents can decide based on their priorities.</p>
        `
        }
      </div>
    </section>
  `;

  document.getElementById("add-compare-select").onchange = (e) => {
    if (e.target.value) toggleCompare(Number(e.target.value));
  };
}

// ---------- Courses, Reviews, Community, About, Profile, Admin ----------

async function renderCourses(root) {
  const data = await api("/api/courses");
  root.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h1>Courses Offered in Bengaluru</h1>
            <p>Browse UG, PG, and Integrated programs across all 9 academic disciplines.</p>
          </div>
        </div>
        <div class="filter-panel" style="grid-template-columns:repeat(3,1fr);">
          <div class="field"><label>Search Course</label><input type="text" id="c-q" placeholder="e.g. Data Science, Law, MBA..." /></div>
          <div class="field"><label>Category</label>
            <select id="c-cat"><option value="">All Categories</option>${COURSE_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select>
          </div>
          <div class="field"><label>Level</label>
            <select id="c-level"><option value="">All Levels</option><option value="UG">UG</option><option value="PG">PG</option><option value="Integrated">Integrated</option></select>
          </div>
        </div>
        <div id="courses-table-wrap" class="table-wrap"></div>
      </div>
    </section>
  `;

  function renderTable(list) {
    document.getElementById("courses-table-wrap").innerHTML = `
      <table>
        <thead><tr><th>Course</th><th>College (Bengaluru)</th><th>Category</th><th>Level &amp; Duration</th><th>Est. Annual Fee</th><th>Specializations</th></tr></thead>
        <tbody>
          ${list
            .map(
              (c) => `
            <tr>
              <td><strong>${esc(c.name)}</strong></td>
              <td><a href="#/college/${esc(c.university_slug)}">${esc(c.university_name)}</a><br/><small class="college-meta">${esc(c.university_area)}</small></td>
              <td>${esc(c.category)}</td>
              <td>${esc(c.level)} &bull; ${esc(c.duration)}</td>
              <td>₹${Number(c.annual_tuition_fee || 0).toLocaleString("en-IN")}/yr</td>
              <td>${esc(c.specializations)}</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `;
  }

  function filterLocal() {
    const q = document.getElementById("c-q").value.trim().toLowerCase();
    const cat = document.getElementById("c-cat").value;
    const lvl = document.getElementById("c-level").value;
    const filtered = data.courses.filter((c) => {
      if (cat && c.category !== cat) return false;
      if (lvl && c.level !== lvl) return false;
      if (q && !`${c.name} ${c.category} ${c.specializations} ${c.university_name}`.toLowerCase().includes(q)) return false;
      return true;
    });
    renderTable(filtered);
  }

  document.getElementById("c-q").oninput = filterLocal;
  document.getElementById("c-cat").onchange = filterLocal;
  document.getElementById("c-level").onchange = filterLocal;
  renderTable(data.courses);
}

async function renderReviewsPage(root) {
  const data = await api("/api/reviews");
  root.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h1>Student, Alumni &amp; Parent Reviews</h1>
            <p>Verified community experiences across Bengaluru campuses.</p>
          </div>
          <select id="rev-role-filter" style="padding:9px 12px;border-radius:9px;border:1px solid var(--border);">
            <option value="">All Roles (Students, Alumni &amp; Parents)</option>
            <option value="student">Current Students</option>
            <option value="alumni">Alumni</option>
            <option value="parent">Parents</option>
          </select>
        </div>
        <div id="reviews-hub-list"></div>
      </div>
    </section>
  `;

  function draw(list) {
    document.getElementById("reviews-hub-list").innerHTML = list
      .map(
        (r) => `
      <div class="review-card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <div>
            <a href="#/college/${esc(r.university_slug)}" style="font-weight:700;font-size:1.05rem;">${esc(r.university_name)}</a>
            <span class="college-meta"> &bull; ${esc(r.university_area)}</span>
          </div>
          <span class="rating-score"><span class="star">&#9733;</span> ${r.overall_experience}/5</span>
        </div>
        <div class="college-meta" style="margin:6px 0;">
          By <strong>${esc(r.display_name)}</strong> <span class="tag">${esc(r.reviewer_role)}</span>
          ${r.user_verified ? `<span class="tag tag-verified">Verified</span>` : ""}
          &bull; ${esc(r.course_studied)} &bull; ${esc(r.academic_or_grad_year)}
        </div>
        <h4 style="margin:8px 0 4px;color:var(--navy);">${esc(r.title)}</h4>
        <p style="margin:0;">${esc(r.written_review)}</p>
        <div class="pros-cons">
          <div class="pros-box"><strong>Pros:</strong> ${esc(r.pros)}</div>
          <div class="cons-box"><strong>Cons:</strong> ${esc(r.cons)}</div>
        </div>
        ${r.parent_perspective ? `<div class="parent-callout"><strong>Parent Perspective:</strong> ${esc(r.parent_perspective)}</div>` : ""}
      </div>
    `
      )
      .join("");
  }

  document.getElementById("rev-role-filter").onchange = (e) => {
    const role = e.target.value;
    draw(role ? data.reviews.filter((r) => r.reviewer_role === role) : data.reviews);
  };
  draw(data.reviews);
}

async function renderCommunity(root) {
  const [commData, uniData] = await Promise.all([api("/api/community"), api("/api/universities")]);
  state.universitiesCache = uniData.universities;

  root.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h1>Bengaluru Student &amp; Parent Community</h1>
            <p>Ask questions about admissions, hostels, PGs, fees, placements, and campus life.</p>
          </div>
          <button class="btn btn-primary" id="ask-question-btn">Ask a Question / Share Experience</button>
        </div>

        <div class="filter-panel" style="grid-template-columns:1fr 1fr;">
          <div class="field"><label>Filter by Topic</label>
            <select id="comm-topic">
              <option value="">All Topics</option>
              <option value="Admissions">Admissions</option>
              <option value="Courses">Courses</option>
              <option value="Placements">Placements</option>
              <option value="Campus Life">Campus Life</option>
              <option value="Hostel">Hostel</option>
              <option value="Fees">Fees</option>
            </select>
          </div>
          <div class="field"><label>Filter by Bengaluru College</label>
            <select id="comm-uni">
              <option value="">All Bengaluru Colleges</option>
              ${uniData.universities.map((u) => `<option value="${u.id}">${esc(u.name)}</option>`).join("")}
            </select>
          </div>
        </div>

        <div id="community-list"></div>
      </div>
    </section>
  `;

  function drawPosts(posts) {
    document.getElementById("community-list").innerHTML = posts
      .map(
        (p) => `
      <div class="review-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div class="tag-list">
            <span class="tag">${esc(p.topic)}</span>
            ${p.university_name ? `<span class="tag tag-official">${esc(p.university_name)}</span>` : ""}
          </div>
          <span class="college-meta">Asked by <strong>${esc(p.display_name)}</strong> (${esc(p.user_category)}) ${p.user_verified ? "&#10003;" : ""}</span>
        </div>
        <h3 style="margin:10px 0 6px;color:var(--navy);">${esc(p.title)}</h3>
        <p style="margin:0 0 12px;">${esc(p.body)}</p>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px;">
          <button class="btn ${p.liked_by_me ? "btn-gold" : "btn-outline"} btn-sm" onclick="window.__likePost(${p.id})">&#128077; Helpful (${p.likes_count})</button>
          <button class="btn btn-outline btn-sm" onclick="window.__replyPost(${p.id})">Reply (${p.replies.length})</button>
          <button class="btn btn-outline btn-sm" onclick="window.__openReport('community_post', ${p.id})">Report</button>
        </div>
        ${
          p.replies.length
            ? `
          <div style="background:var(--soft-grey);padding:12px;border-radius:10px;display:grid;gap:8px;">
            ${p.replies
              .map(
                (rep) => `
              <div style="border-bottom:1px solid var(--border);padding-bottom:6px;">
                <div class="college-meta"><strong>${esc(rep.display_name)}</strong> (${esc(rep.user_category)}) ${rep.user_verified ? "&#10003;" : ""}</div>
                <div style="font-size:0.9rem;">${esc(rep.body)}</div>
              </div>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }
      </div>
    `
      )
      .join("");
  }

  async function refreshCommunity() {
    const topic = encodeURIComponent(document.getElementById("comm-topic").value);
    const uid = encodeURIComponent(document.getElementById("comm-uni").value);
    const res = await api(`/api/community?topic=${topic}&university_id=${uid}`);
    drawPosts(res.posts);
  }

  document.getElementById("comm-topic").onchange = refreshCommunity;
  document.getElementById("comm-uni").onchange = refreshCommunity;
  document.getElementById("ask-question-btn").onclick = () => {
    if (!state.user) {
      showToast("Please log in to ask a question.");
      openAuthModal("login");
      return;
    }
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h2 style="margin:0;color:var(--navy);">Ask the Bengaluru Community</h2>
        <button class="btn btn-outline btn-sm" onclick="window.__closeModal()">Close</button>
      </div>
      <form id="post-form" style="display:grid;gap:12px;">
        <div class="grid-2">
          <div class="field"><label>Topic</label>
            <select id="p-topic"><option>Admissions</option><option>Courses</option><option>Placements</option><option>Campus Life</option><option>Hostel</option><option>Fees</option><option>General</option></select>
          </div>
          <div class="field"><label>Related College (Optional)</label>
            <select id="p-uni"><option value="">General Bengaluru</option>${uniData.universities.map((u) => `<option value="${u.id}">${esc(u.name)}</option>`).join("")}</select>
          </div>
        </div>
        <div class="field"><label>Question / Headline</label><input type="text" id="p-title" required placeholder="What would you like to know?" /></div>
        <div class="field"><label>Details</label><textarea id="p-body" rows="4" required placeholder="Share context so students and parents can give helpful answers..."></textarea></div>
        <button type="submit" class="btn btn-primary">Post Discussion</button>
      </form>
    `);
    document.getElementById("post-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api("/api/community", {
          method: "POST",
          body: JSON.stringify({
            topic: document.getElementById("p-topic").value,
            university_id: document.getElementById("p-uni").value || null,
            title: document.getElementById("p-title").value,
            body: document.getElementById("p-body").value,
          }),
        });
        closeModal();
        showToast("Discussion posted!");
        refreshCommunity();
      } catch (err) {
        showToast(err.message);
      }
    };
  };

  window.__likePost = async (id) => {
    if (!state.user) {
      showToast("Please log in to like discussions.");
      openAuthModal("login");
      return;
    }
    try {
      await api(`/api/community/${id}/like`, { method: "POST" });
      refreshCommunity();
    } catch (err) {
      showToast(err.message);
    }
  };

  window.__replyPost = (id) => {
    if (!state.user) {
      showToast("Please log in to reply.");
      openAuthModal("login");
      return;
    }
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h2 style="margin:0;color:var(--navy);">Post a Reply</h2>
        <button class="btn btn-outline btn-sm" onclick="window.__closeModal()">Close</button>
      </div>
      <form id="reply-form" style="display:grid;gap:12px;">
        <div class="field"><label>Your Answer</label><textarea id="rep-body" rows="4" required placeholder="Share your honest experience..."></textarea></div>
        <button type="submit" class="btn btn-primary">Submit Reply</button>
      </form>
    `);
    document.getElementById("reply-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api(`/api/community/${id}/replies`, {
          method: "POST",
          body: JSON.stringify({ body: document.getElementById("rep-body").value }),
        });
        closeModal();
        showToast("Reply added!");
        refreshCommunity();
      } catch (err) {
        showToast(err.message);
      }
    };
  };

  drawPosts(commData.posts);
}

function renderAbout(root) {
  root.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="stat-box" style="max-width:860px;margin:0 auto;padding:32px;">
          <h1 style="margin-top:0;color:var(--navy);">About CampusTruth Bengaluru</h1>
          <p style="font-size:1.05rem;">
            <strong>"Universities tell you why you should join them. CampusTruth shows you what students and parents actually experience."</strong>
          </p>
          <p>
            CampusTruth Bengaluru is built exclusively for students and families evaluating colleges and universities physically located in <strong>Bengaluru, Karnataka, India</strong>.
          </p>
          <h3 style="color:var(--navy);">Our Data Accuracy &amp; Moderation Standards</h3>
          <ul>
            <li><strong>Bengaluru-Only Directory:</strong> Every listed institution is physically located in Bengaluru.</li>
            <li><strong>Transparent Fee Attribution:</strong> Official published fees are strictly separated from student-reported estimates, with source links and last-updated dates.</li>
            <li><strong>Honest Placement Reporting:</strong> We never fabricate placement percentages or packages; unverified figures are clearly marked.</li>
            <li><strong>Dual Student &amp; Parent Perspectives:</strong> Reviews display student/alumni ratings separately from parent ratings alongside combined scores.</li>
            <li><strong>Privacy &amp; Safety:</strong> Personal verification documents are never exposed publicly.</li>
          </ul>
        </div>
      </div>
    </section>
  `;
}

async function renderProfile(root) {
  if (!state.user) {
    root.innerHTML = `<section class="section"><div class="container"><div class="stat-box">Please log in to view your profile.</div></div></section>`;
    return;
  }
  const data = await api("/api/profile");
  const u = data.user;
  root.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="stat-box" style="margin-bottom:20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <h1 style="margin:0;color:var(--navy);">${esc(u.display_name)}</h1>
              <div class="college-meta">
                Category: <strong>${esc(u.user_category)}</strong> &bull;
                ${u.is_verified ? `<span class="tag tag-verified">Verified Reviewer</span>` : `<span class="tag tag-reported">Verification: ${esc(u.verification_status)}</span>`}
              </div>
            </div>
          </div>
          <p style="margin-top:12px;">Course / Context: ${esc(u.course_name || "Not set")} &bull; Year: ${esc(u.academic_year || "Not set")}</p>
        </div>

        <div class="grid-2">
          <div class="stat-box">
            <h3 style="margin-top:0;color:var(--navy);">My Submitted Reviews (${data.reviews.length})</h3>
            ${data.reviews.map((r) => `<div style="border-bottom:1px solid var(--border);padding:8px 0;"><strong>${esc(r.university_name)}</strong> (${r.overall_experience}/5) &bull; <span class="tag">${esc(r.moderation_status)}</span><div class="college-meta">${esc(r.title)}</div></div>`).join("") || "<p class='college-meta'>No reviews yet.</p>"}
          </div>
          <div class="stat-box">
            <h3 style="margin-top:0;color:var(--navy);">My Community Questions (${data.posts.length})</h3>
            ${data.posts.map((p) => `<div style="border-bottom:1px solid var(--border);padding:8px 0;"><strong>${esc(p.title)}</strong><div class="college-meta">${esc(p.topic)} &bull; ${p.likes_count} helpful</div></div>`).join("") || "<p class='college-meta'>No community posts yet.</p>"}
          </div>
        </div>
      </div>
    </section>
  `;
}

async function renderAdmin(root) {
  if (!state.user || state.user.user_category !== "admin") {
    root.innerHTML = `<section class="section"><div class="container"><div class="stat-box">Administrator access required. Please log in with an Admin account.</div></div></section>`;
    return;
  }
  const data = await api("/api/admin/overview");
  const a = data.analytics;

  root.innerHTML = `
    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h1>CampusTruth Admin Dashboard</h1>
            <p>Manage Bengaluru universities, moderate reviews, resolve reports, and verify users.</p>
          </div>
          <button class="btn btn-primary" id="admin-add-uni-btn">+ Add Bengaluru College</button>
        </div>

        <div class="grid-4" style="margin-bottom:24px;">
          <div class="stat-box"><h4>Bengaluru Colleges</h4><div class="stat-big">${a.total_universities}</div></div>
          <div class="stat-box"><h4>Approved Reviews</h4><div class="stat-big">${a.approved_reviews}</div><div class="college-meta">${a.pending_reviews} pending, ${a.flagged_reviews} flagged</div></div>
          <div class="stat-box"><h4>Open Reports</h4><div class="stat-big">${a.open_reports}</div></div>
          <div class="stat-box"><h4>Users (Verified)</h4><div class="stat-big">${a.total_users} (${a.verified_users})</div></div>
        </div>

        <h2 style="color:var(--navy);">Review Moderation Queue</h2>
        <div class="table-wrap" style="margin-bottom:24px;">
          <table>
            <thead><tr><th>College</th><th>Reviewer</th><th>Title &amp; Excerpt</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${data.reviews
                .map(
                  (r) => `
                <tr>
                  <td>${esc(r.university_name)}</td>
                  <td>${esc(r.display_name)}<br/><small class="college-meta">${esc(r.reviewer_role)}</small></td>
                  <td><strong>${esc(r.title)}</strong>${r.is_suspicious ? ` <span class="tag tag-reported">Suspicious</span>` : ""}<br/><small>${esc(r.written_review.slice(0, 100))}...</small></td>
                  <td><span class="tag">${esc(r.moderation_status)}</span></td>
                  <td style="white-space:nowrap;">
                    <button class="btn btn-primary btn-sm" onclick="window.__modReview(${r.id}, 'approved')">Approve</button>
                    <button class="btn btn-outline btn-sm" onclick="window.__modReview(${r.id}, 'flagged')">Flag</button>
                    <button class="btn btn-danger btn-sm" onclick="window.__modReview(${r.id}, 'rejected')">Reject</button>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div class="grid-2">
          <div>
            <h2 style="color:var(--navy);">Reported Content &amp; Fee Checks</h2>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Type</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${data.reports
                    .map(
                      (rep) => `
                    <tr>
                      <td>${esc(rep.target_type)} #${rep.target_id}</td>
                      <td><strong>${esc(rep.reason)}</strong><br/><small>${esc(rep.details || "")}</small></td>
                      <td><span class="tag">${esc(rep.status)}</span></td>
                      <td>
                        <button class="btn btn-primary btn-sm" onclick="window.__resReport(${rep.id}, 'resolved')">Resolve</button>
                        <button class="btn btn-outline btn-sm" onclick="window.__resReport(${rep.id}, 'dismissed')">Dismiss</button>
                      </td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h2 style="color:var(--navy);">User Verification</h2>
            <div class="table-wrap">
              <table>
                <thead><tr><th>User</th><th>Category</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${data.users
                    .filter((u) => u.user_category !== "admin")
                    .map(
                      (u) => `
                    <tr>
                      <td>${esc(u.display_name)}<br/><small class="college-meta">${esc(u.email)}</small></td>
                      <td>${esc(u.user_category)}</td>
                      <td><span class="tag ${u.is_verified ? "tag-verified" : "tag-reported"}">${esc(u.verification_status)}</span></td>
                      <td>
                        <button class="btn btn-primary btn-sm" onclick="window.__verUser(${u.id}, 'verified')">Verify</button>
                        <button class="btn btn-outline btn-sm" onclick="window.__verUser(${u.id}, 'rejected')">Reject</button>
                      </td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <h2 style="color:var(--navy);margin-top:24px;">Manage Bengaluru Universities</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Area (Bengaluru)</th><th>Type</th><th>Featured</th><th>Actions</th></tr></thead>
            <tbody>
              ${data.universities
                .map(
                  (u) => `
                <tr>
                  <td><strong>${esc(u.name)}</strong></td>
                  <td>${esc(u.area)}</td>
                  <td>${esc(u.university_type)}</td>
                  <td><button class="btn btn-outline btn-sm" onclick="window.__toggleFeat(${u.id})">${u.is_featured ? "Featured &#9733;" : "Standard"}</button></td>
                  <td><button class="btn btn-danger btn-sm" onclick="window.__delUni(${u.id})">Delete</button></td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;

  window.__modReview = async (id, status) => {
    await api(`/api/admin/reviews/${id}/moderate`, { method: "POST", body: JSON.stringify({ status }) });
    showToast(`Review marked ${status}.`);
    renderAdmin(root);
  };
  window.__resReport = async (id, status) => {
    await api(`/api/admin/reports/${id}/resolve`, { method: "POST", body: JSON.stringify({ status }) });
    showToast(`Report ${status}.`);
    renderAdmin(root);
  };
  window.__verUser = async (id, status) => {
    await api(`/api/admin/users/${id}/verify`, { method: "POST", body: JSON.stringify({ status }) });
    showToast(`User ${status}.`);
    renderAdmin(root);
  };
  window.__toggleFeat = async (id) => {
    await api(`/api/admin/universities/${id}/featured`, { method: "POST", body: JSON.stringify({}) });
    showToast("Updated featured status.");
    renderAdmin(root);
  };
  window.__delUni = async (id) => {
    if (!confirm("Delete this Bengaluru university listing?")) return;
    await api(`/api/admin/universities/${id}`, { method: "DELETE" });
    showToast("University deleted.");
    renderAdmin(root);
  };

  document.getElementById("admin-add-uni-btn").onclick = () => {
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h2 style="margin:0;color:var(--navy);">Add Bengaluru University / College</h2>
        <button class="btn btn-outline btn-sm" onclick="window.__closeModal()">Close</button>
      </div>
      <form id="add-uni-form" style="display:grid;gap:12px;">
        <div class="grid-2">
          <div class="field"><label>Full Name</label><input type="text" id="au-name" required /></div>
          <div class="field"><label>Short Name</label><input type="text" id="au-short" required /></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Bengaluru Area</label><input type="text" id="au-area" required placeholder="e.g. Jayanagar, Whitefield" /></div>
          <div class="field"><label>Type</label>
            <select id="au-type"><option>Private</option><option>Government</option><option>Deemed University</option><option>Autonomous</option></select>
          </div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Established Year</label><input type="number" id="au-year" value="2005" required /></div>
          <div class="field"><label>Fee Range Label</label><input type="text" id="au-fee" value="₹1.2L – ₹2.8L / year" required /></div>
        </div>
        <div class="field"><label>Accreditation</label><input type="text" id="au-acc" value="UGC Recognized | NAAC Accredited" required /></div>
        <div class="field"><label>Official Website</label><input type="url" id="au-web" value="https://example.edu.in" required /></div>
        <div class="field"><label>Introduction</label><textarea id="au-intro" rows="3" required></textarea></div>
        <button type="submit" class="btn btn-primary">Create Listing (Bengaluru Only)</button>
      </form>
    `);
    document.getElementById("add-uni-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api("/api/admin/universities", {
          method: "POST",
          body: JSON.stringify({
            city: "Bengaluru",
            name: document.getElementById("au-name").value,
            short_name: document.getElementById("au-short").value,
            area: document.getElementById("au-area").value,
            university_type: document.getElementById("au-type").value,
            established_year: Number(document.getElementById("au-year").value),
            fee_range_label: document.getElementById("au-fee").value,
            accreditation: document.getElementById("au-acc").value,
            official_website: document.getElementById("au-web").value,
            intro: document.getElementById("au-intro").value,
          }),
        });
        closeModal();
        showToast("Bengaluru college added!");
        renderAdmin(root);
      } catch (err) {
        showToast(err.message);
      }
    };
  };
}

// ---------- Router ----------

async function renderRoute() {
  const root = document.getElementById("app-root");
  const rawHash = (location.hash || "#/").slice(1);
  const [routePath, queryString] = rawHash.split("?");
  const queryParams = new URLSearchParams(queryString || "");

  document.querySelectorAll(".nav-links a").forEach((a) => {
    const target = a.getAttribute("data-route");
    a.classList.toggle("active", target === routePath || (target !== "/" && routePath.startsWith(target)));
  });

  try {
    if (routePath === "/" || routePath === "") {
      await renderHome(root);
    } else if (routePath === "/explore") {
      await renderExplore(root, queryParams);
    } else if (routePath.startsWith("/college/")) {
      const slug = routePath.replace("/college/", "");
      await renderCollegeDetail(root, slug);
    } else if (routePath === "/compare") {
      await renderCompare(root);
    } else if (routePath === "/courses") {
      await renderCourses(root);
    } else if (routePath === "/reviews") {
      await renderReviewsPage(root);
    } else if (routePath === "/community") {
      await renderCommunity(root);
    } else if (routePath === "/about") {
      renderAbout(root);
    } else if (routePath === "/profile") {
      await renderProfile(root);
    } else if (routePath === "/admin") {
      await renderAdmin(root);
    } else {
      await renderHome(root);
    }
  } catch (err) {
    root.innerHTML = `<section class="section"><div class="container"><div class="stat-box"><strong>Error:</strong> ${esc(err.message)}</div></div></section>`;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function initApp() {
  document.getElementById("nav-toggle").onclick = () => {
    document.getElementById("nav-links").classList.toggle("open");
  };

  if (state.token) {
    try {
      const me = await api("/api/auth/me");
      state.user = me.user;
    } catch (_) {
      state.token = "";
      localStorage.removeItem("ct_token");
    }
  }
  updateCompareBadge();
  renderNavActions();
  window.addEventListener("hashchange", renderRoute);
  await renderRoute();
}

initApp();
