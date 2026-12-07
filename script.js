const events = [
  { id: 1, title: 'Tech Innovation Summit', date: '2026-12-18', time: '10:00 AM', venue: 'Central Auditorium', category: 'Technology', color: '' },
  { id: 2, title: 'Digital Marketing Workshop', date: '2026-12-21', time: '2:00 PM', venue: 'Conference Hall B', category: 'Workshop', color: 'blue' },
  { id: 3, title: 'Creative Arts Festival', date: '2026-12-28', time: '11:30 AM', venue: 'Open Air Theatre', category: 'Culture', color: 'orange' },
  { id: 4, title: 'Future Entrepreneurs Meetup', date: '2027-01-05', time: '4:00 PM', venue: 'Innovation Lab', category: 'Networking', color: 'green' },
  { id: 5, title: 'AI & Cloud Computing Seminar', date: '2027-01-12', time: '10:30 AM', venue: 'Tech Block 2', category: 'Technology', color: '' },
  { id: 6, title: 'Career Readiness Workshop', date: '2027-01-18', time: '1:00 PM', venue: 'Placement Cell', category: 'Workshop', color: 'blue' }
];

const APPS_SCRIPT_URL = 'PASTE_YOUR_DEPLOYED_APPS_SCRIPT_URL_HERE';

function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`));
}

function renderEvents(filter = 'All') {
  const grid = document.querySelector('#eventsGrid');
  const filtered = filter === 'All' ? events : events.filter(event => event.category === filter);
  grid.innerHTML = filtered.map(event => `
    <article class="event-card">
      <div class="event-banner ${event.color}"><span class="event-category">${event.category}</span></div>
      <div class="event-body">
        <h3>${event.title}</h3>
        <div class="event-meta">📅 ${formatDate(event.date)}<br>⏰ ${event.time}<br>📍 ${event.venue}</div>
        <button class="button primary register-button" data-event="${event.title}">Register Now</button>
      </div>
    </article>`).join('');
  document.querySelector('#eventCount').textContent = events.length;
}

function setupFilters() {
  const categories = ['All', ...new Set(events.map(event => event.category))];
  const container = document.querySelector('#eventFilters');
  container.innerHTML = categories.map(category => `<button class="filter ${category === 'All' ? 'active' : ''}" data-filter="${category}">${category}</button>`).join('');
}

function setupTheme() {
  const saved = localStorage.getItem('eventhub-theme') || 'light';
  document.documentElement.dataset.theme = saved;
  const button = document.querySelector('#themeToggle');
  button.textContent = saved === 'dark' ? '☀️' : '🌙';
  button.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('eventhub-theme', next);
    button.textContent = next === 'dark' ? '☀️' : '🌙';
  });
}

function generateRegistrationId() {
  const random = Math.floor(100000 + Math.random() * 900000);
  return `EVT-${Date.now().toString().slice(-6)}-${random}`;
}

function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4000);
}

function setupRegistration() {
  const form = document.querySelector('#registrationForm');
  const select = document.querySelector('#eventSelect');
  select.innerHTML += events.map(event => `<option value="${event.title}">${event.title}</option>`).join('');

  document.addEventListener('click', event => {
    if (event.target.matches('.register-button')) {
      select.value = event.target.dataset.event;
      document.querySelector('#register').scrollIntoView({ behavior: 'smooth' });
    }
  });

  form.addEventListener('submit', async submitEvent => {
    submitEvent.preventDefault();
    const message = document.querySelector('#formMessage');
    if (!form.checkValidity()) {
      message.textContent = 'Please enter valid details in all required fields.';
      message.className = 'form-message error';
      form.reportValidity();
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Submitting...';

    const registrationId = generateRegistrationId();
    const formData = Object.fromEntries(new FormData(form).entries());
    const payload = { action: 'register', registrationId, ...formData, registeredAt: new Date().toLocaleString('en-IN') };

    try {
      if (!APPS_SCRIPT_URL.startsWith('https://')) throw new Error('Demo mode');
      await fetch(APPS_SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: JSON.stringify(payload) });
    } catch (error) {
      if (error.message !== 'Demo mode') console.error(error);
    }

    message.textContent = `Registration successful! Your ID: ${registrationId}`;
    message.className = 'form-message success';
    showToast(`Registered successfully • ${registrationId}`);
    form.reset();
    submitButton.disabled = false;
    submitButton.textContent = 'Complete Registration';
  });
}

setupTheme();
setupFilters();
renderEvents();
setupRegistration();

document.querySelector('#eventFilters').addEventListener('click', event => {
  if (!event.target.matches('.filter')) return;
  document.querySelectorAll('.filter').forEach(button => button.classList.remove('active'));
  event.target.classList.add('active');
  renderEvents(event.target.dataset.filter);
});

document.querySelector('.menu-toggle').addEventListener('click', event => {
  const links = document.querySelector('.nav-links');
  links.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', links.classList.contains('open'));
});
