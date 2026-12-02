/**
 * PetPal - Pet Health, Vaccination, Deworming & Medical History Tracker
 */

(function (global) {
  'use strict';

  function getDueStatus(nextDueStr) {
    if (!nextDueStr) return { label: 'Recorded', cls: 'badge-info', overdue: false };
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var due = new Date(nextDueStr + 'T00:00:00');
    if (isNaN(due.getTime())) return { label: 'Recorded', cls: 'badge-info', overdue: false };

    var diffDays = Math.ceil((due.getTime() - today.getTime()) / 86400000);
    if (diffDays < 0) {
      return { label: 'Overdue (' + Math.abs(diffDays) + 'd)', cls: 'badge-overdue', overdue: true };
    }
    if (diffDays <= 14) {
      return { label: 'Due Soon (' + diffDays + 'd)', cls: 'badge-pending', overdue: false };
    }
    return { label: 'Up to Date', cls: 'badge-approved', overdue: false };
  }

  function initHealthPage() {
    var root = document.getElementById('healthPageRoot');
    if (!root) return;

    var user = global.PetPalAuth.requireAuth(['owner', 'admin']);
    if (!user) return;

    var selectedPetId = null;

    var addPetForm = document.getElementById('addHealthPetForm');
    var petSelectList = document.getElementById('healthPetsList');
    var detailPanel = document.getElementById('healthPetDetailPanel');

    function getMyHealthPets() {
      var all = getData('health_pets', []);
      if (user.role === 'admin') return all;
      return all.filter(function (p) { return p.ownerId === user.id; });
    }

    function renderPetList() {
      var pets = getMyHealthPets();
      var esc = global.PetPalStorage.escapeHtml;

      if (!pets.length) {
        selectedPetId = null;
        petSelectList.innerHTML =
          '<div class="empty-state card">' +
          '  <div class="empty-icon">🩺</div>' +
          '  <h3>No Pet Profiles Yet</h3>' +
          '  <p>Add your pet using the form above to track vaccinations, deworming, and allergies.</p>' +
          '</div>';
        detailPanel.innerHTML = '';
        return;
      }

      if (!selectedPetId || !pets.some(function (p) { return p.id === selectedPetId; })) {
        selectedPetId = pets[0].id;
      }

      petSelectList.innerHTML = pets.map(function (pet) {
        var overdueCount = (pet.vaccinations || []).filter(function (v) {
          return getDueStatus(v.nextDue).overdue;
        }).length;
        var activeCls = pet.id === selectedPetId ? ' active' : '';
        return (
          '<div class="card health-pet-pill' + activeCls + '" data-select-pet="' + esc(pet.id) + '">' +
          '  <img src="' + esc(pet.image || '') + '" alt="' + esc(pet.name) + '" class="thumb-img">' +
          '  <div class="health-pet-pill-info">' +
          '    <h4>' + esc(pet.name) + '</h4>' +
          '    <p class="text-sm text-muted">' + esc(pet.breed) + ' • ' + esc(pet.age) + '</p>' +
          (overdueCount > 0
            ? '<span class="badge badge-overdue">' + overdueCount + ' Overdue Vaccine' + (overdueCount > 1 ? 's' : '') + '</span>'
            : '<span class="badge badge-approved">Health Active</span>') +
          '  </div>' +
          '</div>'
        );
      }).join('');

      renderSelectedPetDetail(pets.find(function (p) { return p.id === selectedPetId; }));
    }

    function renderSelectedPetDetail(pet) {
      if (!pet) {
        detailPanel.innerHTML = '';
        return;
      }
      var esc = global.PetPalStorage.escapeHtml;
      var vaccinations = pet.vaccinations || [];
      var dewormings = pet.dewormings || [];
      var medical = pet.medicalHistory || [];

      var vacRows = vaccinations.length
        ? vaccinations.map(function (v) {
            var st = getDueStatus(v.nextDue);
            return (
              '<tr class="' + (st.overdue ? 'row-overdue' : '') + '">' +
              '  <td><strong>' + esc(v.vaccine) + '</strong>' + (v.notes ? '<div class="text-xs text-muted">' + esc(v.notes) + '</div>' : '') + '</td>' +
              '  <td>' + global.PetPalStorage.formatDate(v.dateGiven) + '</td>' +
              '  <td>' + global.PetPalStorage.formatDate(v.nextDue) + '</td>' +
              '  <td>' + esc(v.vet || '—') + '</td>' +
              '  <td><span class="badge ' + st.cls + '">' + esc(st.label) + '</span></td>' +
              '  <td><button type="button" class="btn btn-sm btn-danger-outline js-del-record" data-kind="vaccinations" data-rid="' + esc(v.id) + '">Delete</button></td>' +
              '</tr>'
            );
          }).join('')
        : '<tr><td colspan="6" class="text-muted text-center">No vaccination records yet.</td></tr>';

      var dewRows = dewormings.length
        ? dewormings.map(function (d) {
            var st = getDueStatus(d.nextDue);
            return (
              '<tr class="' + (st.overdue ? 'row-overdue' : '') + '">' +
              '  <td><strong>' + esc(d.medication) + '</strong>' + (d.notes ? '<div class="text-xs text-muted">' + esc(d.notes) + '</div>' : '') + '</td>' +
              '  <td>' + global.PetPalStorage.formatDate(d.dateGiven) + '</td>' +
              '  <td>' + global.PetPalStorage.formatDate(d.nextDue) + '</td>' +
              '  <td><span class="badge ' + st.cls + '">' + esc(st.label) + '</span></td>' +
              '  <td><button type="button" class="btn btn-sm btn-danger-outline js-del-record" data-kind="dewormings" data-rid="' + esc(d.id) + '">Delete</button></td>' +
              '</tr>'
            );
          }).join('')
        : '<tr><td colspan="5" class="text-muted text-center">No deworming records yet.</td></tr>';

      var medItems = medical.length
        ? medical.map(function (m) {
            var typeCls = m.recordType === 'Allergy' ? 'badge-overdue' : 'badge-info';
            return (
              '<div class="medical-item">' +
              '  <div>' +
              '    <span class="badge ' + typeCls + '">' + esc(m.recordType) + '</span> ' +
              '    <strong>' + esc(m.title) + '</strong>' +
              '    <span class="text-sm text-muted"> • ' + global.PetPalStorage.formatDate(m.date) + '</span>' +
              '    <p class="text-sm">' + esc(m.notes || 'No extra notes.') + '</p>' +
              '  </div>' +
              '  <button type="button" class="btn btn-sm btn-danger-outline js-del-record" data-kind="medicalHistory" data-rid="' + esc(m.id) + '">Delete</button>' +
              '</div>'
            );
          }).join('')
        : '<p class="text-muted">No allergies or medical history recorded.</p>';

      detailPanel.innerHTML =
        '<div class="card health-header-card">' +
        '  <div class="health-pet-banner">' +
        '    <img src="' + esc(pet.image || '') + '" alt="' + esc(pet.name) + '" class="health-avatar">' +
        '    <div>' +
        '      <h2>' + esc(pet.name) + '</h2>' +
        '      <p class="text-muted">' + esc(pet.type || 'Pet') + ' • ' + esc(pet.breed) + ' • Age: ' + esc(pet.age) + (pet.weight ? ' • Weight: ' + esc(pet.weight) : '') + '</p>' +
        '    </div>' +
        '  </div>' +
        '  <button type="button" id="deleteHealthPetBtn" class="btn btn-sm btn-danger-outline">Remove Pet Profile</button>' +
        '</div>' +

        '<div class="card health-section-card">' +
        '  <div class="section-head-row">' +
        '    <h3>💉 Vaccination Records</h3>' +
        '    <span class="text-sm text-muted">Overdue vaccines are highlighted in red</span>' +
        '  </div>' +
        '  <form id="addVaccineForm" class="inline-form-grid">' +
        '    <input type="text" id="vacName" placeholder="Vaccine (e.g., Rabies)" required>' +
        '    <div><label class="mini-label" for="vacGiven">Date Given</label><input type="date" id="vacGiven" required></div>' +
        '    <div><label class="mini-label" for="vacDue">Next Due Date</label><input type="date" id="vacDue" required></div>' +
        '    <input type="text" id="vacVet" placeholder="Vet / Clinic (optional)">' +
        '    <input type="text" id="vacNotes" placeholder="Notes (optional)">' +
        '    <button type="submit" class="btn btn-primary btn-sm">+ Add Vaccine</button>' +
        '  </form>' +
        '  <div class="table-wrap">' +
        '    <table class="data-table">' +
        '      <thead><tr><th>Vaccine</th><th>Date Given</th><th>Next Due</th><th>Vet</th><th>Status</th><th>Action</th></tr></thead>' +
        '      <tbody>' + vacRows + '</tbody>' +
        '    </table>' +
        '  </div>' +
        '</div>' +

        '<div class="card health-section-card">' +
        '  <h3>💊 Deworming Records</h3>' +
        '  <form id="addDewormForm" class="inline-form-grid">' +
        '    <input type="text" id="dewMed" placeholder="Medication (e.g., Drontal)" required>' +
        '    <div><label class="mini-label" for="dewGiven">Date Given</label><input type="date" id="dewGiven" required></div>' +
        '    <div><label class="mini-label" for="dewDue">Next Due Date</label><input type="date" id="dewDue" required></div>' +
        '    <input type="text" id="dewNotes" placeholder="Dosage / notes">' +
        '    <button type="submit" class="btn btn-primary btn-sm">+ Add Deworming</button>' +
        '  </form>' +
        '  <div class="table-wrap">' +
        '    <table class="data-table">' +
        '      <thead><tr><th>Medication</th><th>Date Given</th><th>Next Due</th><th>Status</th><th>Action</th></tr></thead>' +
        '      <tbody>' + dewRows + '</tbody>' +
        '    </table>' +
        '  </div>' +
        '</div>' +

        '<div class="card health-section-card">' +
        '  <h3>🩺 Allergies & Medical History</h3>' +
        '  <form id="addMedicalForm" class="inline-form-grid">' +
        '    <select id="medType" required>' +
        '      <option value="Allergy">Allergy</option>' +
        '      <option value="Condition">Medical Condition</option>' +
        '      <option value="Medication">Ongoing Medication</option>' +
        '      <option value="Surgery">Surgery / Procedure</option>' +
        '      <option value="Checkup">General Checkup</option>' +
        '    </select>' +
        '    <input type="text" id="medTitle" placeholder="Allergy or condition title" required>' +
        '    <div><label class="mini-label" for="medDate">Date</label><input type="date" id="medDate" required></div>' +
        '    <input type="text" id="medNotes" placeholder="Symptoms, treatment or notes">' +
        '    <button type="submit" class="btn btn-primary btn-sm">+ Add Record</button>' +
        '  </form>' +
        '  <div class="medical-list">' + medItems + '</div>' +
        '</div>';

      bindDetailEvents(pet);
    }

    function bindDetailEvents(pet) {
      var delPetBtn = document.getElementById('deleteHealthPetBtn');
      if (delPetBtn) {
        delPetBtn.addEventListener('click', function () {
          deleteItem('health_pets', pet.id);
          global.PetPalLayout.showToast(pet.name + ' profile removed.', 'info');
          renderPetList();
        });
      }

      var vacForm = document.getElementById('addVaccineForm');
      if (vacForm) {
        vacForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var vaccine = document.getElementById('vacName').value.trim();
          var dateGiven = document.getElementById('vacGiven').value;
          var nextDue = document.getElementById('vacDue').value;
          var vet = document.getElementById('vacVet').value.trim();
          var notes = document.getElementById('vacNotes').value.trim();
          if (!vaccine || !dateGiven || !nextDue) return;

          var nextList = (pet.vaccinations || []).concat([{
            id: generateId('vac'),
            vaccine: vaccine,
            dateGiven: dateGiven,
            nextDue: nextDue,
            vet: vet,
            notes: notes
          }]);
          updateItem('health_pets', pet.id, { vaccinations: nextList });
          if (global.PetPalNotifications) {
            global.PetPalNotifications.syncVaccinationAlerts(user);
          }
          global.PetPalLayout.showToast('Vaccination record added!', 'success');
          renderPetList();
        });
      }

      var dewForm = document.getElementById('addDewormForm');
      if (dewForm) {
        dewForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var medication = document.getElementById('dewMed').value.trim();
          var dateGiven = document.getElementById('dewGiven').value;
          var nextDue = document.getElementById('dewDue').value;
          var notes = document.getElementById('dewNotes').value.trim();
          if (!medication || !dateGiven || !nextDue) return;

          var nextList = (pet.dewormings || []).concat([{
            id: generateId('dew'),
            medication: medication,
            dateGiven: dateGiven,
            nextDue: nextDue,
            notes: notes
          }]);
          updateItem('health_pets', pet.id, { dewormings: nextList });
          global.PetPalLayout.showToast('Deworming record added!', 'success');
          renderPetList();
        });
      }

      var medForm = document.getElementById('addMedicalForm');
      if (medForm) {
        medForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var recordType = document.getElementById('medType').value;
          var title = document.getElementById('medTitle').value.trim();
          var date = document.getElementById('medDate').value;
          var notes = document.getElementById('medNotes').value.trim();
          if (!title || !date) return;

          var nextList = (pet.medicalHistory || []).concat([{
            id: generateId('med'),
            recordType: recordType,
            title: title,
            date: date,
            notes: notes
          }]);
          updateItem('health_pets', pet.id, { medicalHistory: nextList });
          global.PetPalLayout.showToast('Medical history entry added!', 'success');
          renderPetList();
        });
      }

      detailPanel.querySelectorAll('.js-del-record').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var kind = btn.getAttribute('data-kind');
          var rid = btn.getAttribute('data-rid');
          var arr = (pet[kind] || []).filter(function (item) { return item.id !== rid; });
          var patch = {};
          patch[kind] = arr;
          updateItem('health_pets', pet.id, patch);
          global.PetPalLayout.showToast('Record deleted.', 'info');
          renderPetList();
        });
      });
    }

    petSelectList.addEventListener('click', function (e) {
      var pill = e.target.closest('[data-select-pet]');
      if (!pill) return;
      selectedPetId = pill.getAttribute('data-select-pet');
      renderPetList();
    });

    if (addPetForm) {
      addPetForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = document.getElementById('hpName').value.trim();
        var type = document.getElementById('hpType').value;
        var breed = document.getElementById('hpBreed').value.trim();
        var age = document.getElementById('hpAge').value.trim();
        var weight = document.getElementById('hpWeight').value.trim();
        var image = document.getElementById('hpImage').value.trim();

        if (!name || !breed || !age) {
          global.PetPalLayout.showToast('Please enter pet name, breed, and age.', 'error');
          return;
        }

        var created = addItem('health_pets', {
          id: generateId('hp'),
          ownerId: user.id,
          name: name,
          type: type,
          breed: breed,
          age: age,
          weight: weight,
          image: image || 'https://placehold.co/400x300/fff0e8/ff7a45?text=' + encodeURIComponent(name),
          vaccinations: [],
          dewormings: [],
          medicalHistory: []
        });

        selectedPetId = created.id;
        addPetForm.reset();
        global.PetPalLayout.showToast(name + ' health profile created!', 'success');
        renderPetList();
      });
    }

    renderPetList();
  }

  document.addEventListener('DOMContentLoaded', initHealthPage);

  global.PetPalHealth = {
    getDueStatus: getDueStatus
  };
})(window);
