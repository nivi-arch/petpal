/**
 * PetPal - Veterinary Appointment Booking & Slot Management
 */

(function (global) {
  'use strict';

  function isSlotBooked(vetId, dateStr, timeSlot) {
    if (!vetId || !dateStr || !timeSlot) return false;
    var appts = getData('appointments', []);
    return appts.some(function (a) {
      return a.vetId === vetId && a.date === dateStr && a.timeSlot === timeSlot && a.status !== 'Cancelled';
    });
  }

  function initVetsPage() {
    var vetsGrid = document.getElementById('vetsGrid');
    if (!vetsGrid) return;

    var user = global.PetPalAuth.getCurrentUser();
    var cityFilter = document.getElementById('vetCityFilter');
    var searchInput = document.getElementById('vetSearchInput');

    var modal = document.getElementById('bookVetModal');
    var closeModalBtn = document.getElementById('closeBookVetModal');
    var bookingForm = document.getElementById('bookVetForm');
    var modalVetTitle = document.getElementById('bookingVetTitle');
    var bookingVetIdInput = document.getElementById('bookingVetId');
    var bookingPetSelect = document.getElementById('bookingPetSelect');
    var bookingPetCustomWrap = document.getElementById('bookingPetCustomWrap');
    var bookingPetCustom = document.getElementById('bookingPetCustom');
    var bookingDateInput = document.getElementById('bookingDate');
    var bookingSlotsContainer = document.getElementById('bookingSlotsContainer');
    var bookingReasonInput = document.getElementById('bookingReason');

    var myApptsList = document.getElementById('myAppointmentsList');
    var selectedSlot = '';

    var todayStr = new Date().toISOString().split('T')[0];
    if (bookingDateInput) {
      bookingDateInput.min = todayStr;
      bookingDateInput.value = todayStr;
    }

    function populateVetCities() {
      if (!cityFilter) return;
      var vets = getData('vets', []);
      var seen = {};
      var cities = [];
      vets.forEach(function (v) {
        if (v.city && !seen[v.city]) {
          seen[v.city] = true;
          cities.push(v.city);
        }
      });
      cities.sort();
      cityFilter.innerHTML = '<option value="all">All Cities</option>' +
        cities.map(function (c) {
          var esc = global.PetPalStorage.escapeHtml;
          return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
        }).join('');
    }

    function renderVets() {
      var vets = getData('vets', []);
      var q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      var city = cityFilter ? cityFilter.value : 'all';
      var esc = global.PetPalStorage.escapeHtml;

      var filtered = vets.filter(function (v) {
        if (city !== 'all' && v.city !== city) return false;
        if (q) {
          var hay = (v.name + ' ' + v.clinic + ' ' + v.specialty + ' ' + v.city).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (!filtered.length) {
        vetsGrid.innerHTML =
          '<div class="empty-state card grid-full">' +
          '  <div class="empty-icon">🩺</div>' +
          '  <h3>No veterinarians found</h3>' +
          '  <p>Try clearing your city or specialty filter.</p>' +
          '</div>';
        return;
      }

      vetsGrid.innerHTML = filtered.map(function (vet) {
        var slotsPreview = (vet.timeSlots || []).map(function (s) {
          var bookedToday = isSlotBooked(vet.id, todayStr, s);
          return '<span class="slot-chip ' + (bookedToday ? 'slot-chip-booked' : '') + '">' + esc(s) + '</span>';
        }).join('');

        return (
          '<article class="card vet-card">' +
          '  <div class="vet-card-top">' +
          '    <img src="' + esc(vet.image) + '" alt="' + esc(vet.name) + '" class="vet-avatar">' +
          '    <div>' +
          '      <h3>' + esc(vet.name) + '</h3>' +
          '      <p class="vet-specialty">' + esc(vet.specialty) + '</p>' +
          '      <p class="text-sm text-muted">🏥 ' + esc(vet.clinic) + ' • 📍 ' + esc(vet.city) + '</p>' +
          '    </div>' +
          '  </div>' +
          '  <div class="vet-stats">' +
          '    <span>⭐ ' + esc(vet.rating) + '</span>' +
          '    <span>💼 ' + esc(vet.experience) + '</span>' +
          '    <span class="price-tag">' + global.PetPalStorage.formatPrice(vet.fee) + ' visit</span>' +
          '  </div>' +
          '  <div class="vet-slots-preview">' +
          '    <div class="text-xs text-muted">Today’s slots:</div>' +
          '    <div class="slot-chips">' + slotsPreview + '</div>' +
          '  </div>' +
          '  <button type="button" class="btn btn-primary btn-block js-book-vet" data-vet-id="' + esc(vet.id) + '">Book Appointment</button>' +
          '</article>'
        );
      }).join('');
    }

    function populatePetOptions() {
      if (!bookingPetSelect) return;
      var esc = global.PetPalStorage.escapeHtml;
      var healthPets = user
        ? getData('health_pets', []).filter(function (p) { return p.ownerId === user.id; })
        : [];

      var options = healthPets.map(function (p) {
        return '<option value="' + esc(p.name) + '">' + esc(p.name) + ' (' + esc(p.breed) + ')</option>';
      }).join('');

      bookingPetSelect.innerHTML = options + '<option value="__custom__">+ Enter pet name manually</option>';
      toggleCustomPetInput();
    }

    function toggleCustomPetInput() {
      if (!bookingPetSelect || !bookingPetCustomWrap) return;
      if (bookingPetSelect.value === '__custom__') {
        bookingPetCustomWrap.classList.remove('hidden');
        if (bookingPetCustom) bookingPetCustom.required = true;
      } else {
        bookingPetCustomWrap.classList.add('hidden');
        if (bookingPetCustom) bookingPetCustom.required = false;
      }
    }

    function renderModalSlots() {
      if (!bookingSlotsContainer || !bookingVetIdInput || !bookingDateInput) return;
      var vetId = bookingVetIdInput.value;
      var dateStr = bookingDateInput.value;
      var vet = getData('vets', []).find(function (v) { return v.id === vetId; });
      if (!vet) return;

      selectedSlot = '';
      var esc = global.PetPalStorage.escapeHtml;

      bookingSlotsContainer.innerHTML = (vet.timeSlots || []).map(function (slot) {
        var booked = isSlotBooked(vetId, dateStr, slot);
        return (
          '<button type="button" class="slot-select-btn' + (booked ? ' is-booked' : '') + '" ' +
          (booked ? 'disabled ' : '') +
          'data-slot="' + esc(slot) + '">' +
          esc(slot) + (booked ? ' (Booked)' : '') +
          '</button>'
        );
      }).join('');
    }

    function openBookingModal(vetId) {
      if (!user) {
        global.PetPalLayout.showToast('Please login first to book a vet appointment.', 'warning');
        setTimeout(function () {
          window.location.href = 'login.html?reason=auth';
        }, 600);
        return;
      }
      var vet = getData('vets', []).find(function (v) { return v.id === vetId; });
      if (!vet) return;

      bookingVetIdInput.value = vet.id;
      modalVetTitle.textContent = 'Book with ' + vet.name + ' (' + global.PetPalStorage.formatPrice(vet.fee) + ')';
      bookingDateInput.value = todayStr;
      populatePetOptions();
      renderModalSlots();
      modal.classList.remove('hidden');
    }

    function renderMyAppointments() {
      if (!myApptsList) return;
      if (!user) {
        myApptsList.innerHTML =
          '<div class="empty-state card">' +
          '  <div class="empty-icon">📅</div>' +
          '  <h3>Sign in to view your appointments</h3>' +
          '  <p>Book and manage your pet’s veterinary visits once logged in.</p>' +
          '  <a href="login.html" class="btn btn-primary btn-sm">Login</a>' +
          '</div>';
        return;
      }

      var appts = getData('appointments', []).filter(function (a) {
        return user.role === 'admin' ? true : a.userId === user.id;
      });
      var esc = global.PetPalStorage.escapeHtml;

      if (!appts.length) {
        myApptsList.innerHTML =
          '<div class="empty-state card">' +
          '  <div class="empty-icon">📅</div>' +
          '  <h3>No appointments booked yet</h3>' +
          '  <p>Select any specialist above to reserve an available date and time slot.</p>' +
          '</div>';
        return;
      }

      myApptsList.innerHTML = appts.map(function (a) {
        var badgeCls = a.status === 'Confirmed' ? 'badge-approved' : (a.status === 'Cancelled' ? 'badge-rejected' : 'badge-pending');
        return (
          '<div class="card appt-card">' +
          '  <div class="appt-info">' +
          '    <div class="appt-top">' +
          '      <h4>' + esc(a.vetName) + ' — <span class="text-primary">' + esc(a.petName) + '</span></h4>' +
          '      <span class="badge ' + badgeCls + '">' + esc(a.status) + '</span>' +
          '    </div>' +
          '    <p class="text-sm text-muted">🏥 ' + esc(a.clinic) + ' • 📅 ' + global.PetPalStorage.formatDate(a.date) + ' at <strong>' + esc(a.timeSlot) + '</strong> • Fee: ' + global.PetPalStorage.formatPrice(a.fee) + '</p>' +
          '    <p class="text-sm">Reason: ' + esc(a.reason) + '</p>' +
          '  </div>' +
          '  <div class="appt-actions">' +
          (a.status !== 'Cancelled'
            ? '<button type="button" class="btn btn-sm btn-danger-outline js-cancel-appt" data-id="' + esc(a.id) + '">Cancel Appointment</button>'
            : '<span class="text-xs text-muted">Slot released</span>') +
          '  </div>' +
          '</div>'
        );
      }).join('');
    }

    vetsGrid.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-book-vet');
      if (!btn) return;
      openBookingModal(btn.getAttribute('data-vet-id'));
    });

    if (bookingPetSelect) {
      bookingPetSelect.addEventListener('change', toggleCustomPetInput);
    }

    if (bookingDateInput) {
      bookingDateInput.addEventListener('change', renderModalSlots);
    }

    if (bookingSlotsContainer) {
      bookingSlotsContainer.addEventListener('click', function (e) {
        var btn = e.target.closest('.slot-select-btn');
        if (!btn || btn.disabled) return;
        bookingSlotsContainer.querySelectorAll('.slot-select-btn').forEach(function (b) {
          b.classList.remove('selected');
        });
        btn.classList.add('selected');
        selectedSlot = btn.getAttribute('data-slot');
      });
    }

    if (closeModalBtn && modal) {
      closeModalBtn.addEventListener('click', function () {
        modal.classList.add('hidden');
      });
    }
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) modal.classList.add('hidden');
      });
    }

    if (bookingForm) {
      bookingForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!user) return;

        var vetId = bookingVetIdInput.value;
        var vet = getData('vets', []).find(function (v) { return v.id === vetId; });
        if (!vet) return;

        var dateStr = bookingDateInput.value;
        var petName = bookingPetSelect.value === '__custom__'
          ? (bookingPetCustom ? bookingPetCustom.value.trim() : '')
          : bookingPetSelect.value;
        var reason = bookingReasonInput.value.trim();

        if (!petName || !dateStr || !selectedSlot || !reason) {
          global.PetPalLayout.showToast('Please select a pet, date, available time slot, and reason.', 'error');
          return;
        }

        // Double-booking guard
        if (isSlotBooked(vet.id, dateStr, selectedSlot)) {
          global.PetPalLayout.showToast('That slot was just booked. Please pick another time.', 'error');
          renderModalSlots();
          return;
        }

        addItem('appointments', {
          id: generateId('appt'),
          vetId: vet.id,
          vetName: vet.name,
          clinic: vet.clinic,
          userId: user.id,
          userName: user.name,
          petName: petName,
          date: dateStr,
          timeSlot: selectedSlot,
          reason: reason,
          fee: vet.fee,
          status: 'Confirmed'
        });

        if (global.PetPalNotifications) {
          global.PetPalNotifications.createNotification({
            userId: user.id,
            title: 'Booking Confirmation',
            message: 'Confirmed vet visit with ' + vet.name + ' for ' + petName + ' on ' + dateStr + ' at ' + selectedSlot + '.',
            type: 'success',
            link: 'vets.html'
          });
        }

        bookingForm.reset();
        modal.classList.add('hidden');
        renderVets();
        renderMyAppointments();
        global.PetPalLayout.showToast('Appointment confirmed with ' + vet.name + '!', 'success');
      });
    }

    if (myApptsList) {
      myApptsList.addEventListener('click', function (e) {
        var btn = e.target.closest('.js-cancel-appt');
        if (!btn) return;
        var id = btn.getAttribute('data-id');
        var updated = updateItem('appointments', id, { status: 'Cancelled' });
        if (updated && global.PetPalNotifications && user) {
          global.PetPalNotifications.createNotification({
            userId: user.id,
            title: 'Appointment Cancelled',
            message: 'Cancelled visit with ' + updated.vetName + ' on ' + updated.date + ' (' + updated.timeSlot + ').',
            type: 'warning',
            link: 'vets.html'
          });
        }
        global.PetPalLayout.showToast('Appointment cancelled and slot released.', 'info');
        renderVets();
        renderMyAppointments();
      });
    }

    [searchInput, cityFilter].forEach(function (el) {
      if (!el) return;
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderVets);
    });

    populateVetCities();
    renderVets();
    renderMyAppointments();
  }

  document.addEventListener('DOMContentLoaded', initVetsPage);
})(window);
