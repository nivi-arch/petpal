/**
 * PetPal - Pets Marketplace, Detail View & Adoption Management
 */

(function (global) {
  'use strict';

  function createPetCardHtml(pet) {
    var esc = global.PetPalStorage.escapeHtml;
    var priceText = global.PetPalStorage.formatPrice(pet.price, true);
    var statusClass = pet.status === 'Approved' ? 'badge-available' : (pet.status === 'Pending' ? 'badge-pending' : 'badge-danger');
    var ageText = pet.ageLabel || (pet.age + ' yr' + (Number(pet.age) === 1 ? '' : 's'));

    return (
      '<article class="card pet-card">' +
      '  <div class="card-img-wrap">' +
      '    <img src="' + esc(pet.image) + '" alt="' + esc(pet.name) + '" class="card-img" loading="lazy">' +
      '    <span class="badge ' + statusClass + ' card-badge-top">' + esc(pet.status) + '</span>' +
      '    <span class="badge badge-type card-badge-bottom">' + esc(pet.type) + '</span>' +
      '  </div>' +
      '  <div class="card-body">' +
      '    <div class="pet-card-header">' +
      '      <h3>' + esc(pet.name) + '</h3>' +
      '      <span class="price-tag">' + esc(priceText) + '</span>' +
      '    </div>' +
      '    <p class="pet-breed">' + esc(pet.breed) + '</p>' +
      '    <div class="pet-meta">' +
      '      <span>🎂 ' + esc(ageText) + '</span>' +
      '      <span>📍 ' + esc(pet.city) + '</span>' +
      '    </div>' +
      '    <div class="card-footer-actions">' +
      '      <a href="pet-detail.html?id=' + encodeURIComponent(pet.id) + '" class="btn btn-outline btn-sm">View Details</a>' +
      (pet.status === 'Approved'
        ? '<a href="adopt.html?petId=' + encodeURIComponent(pet.id) + '" class="btn btn-primary btn-sm">Adopt / Buy</a>'
        : '<span class="text-muted text-sm">' + esc(pet.status) + '</span>') +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  function initHomeFeaturedPets() {
    var grid = document.getElementById('featuredPetsGrid');
    if (!grid) return;

    var available = getData('pets', []).filter(function (p) {
      return p.status === 'Approved';
    });
    var featured = available.slice(0, 4);

    if (!featured.length) {
      grid.innerHTML = '<div class="empty-state card"><div class="empty-icon">🐾</div><h3>No pets listed yet</h3></div>';
      return;
    }

    grid.innerHTML = featured.map(createPetCardHtml).join('');
  }

  function initPetsMarketplace() {
    var grid = document.getElementById('petsGrid');
    if (!grid) return;

    var searchInput = document.getElementById('petSearchInput');
    var typeFilter = document.getElementById('petTypeFilter');
    var ageFilter = document.getElementById('petAgeFilter');
    var cityFilter = document.getElementById('petCityFilter');
    var priceFilter = document.getElementById('petPriceFilter');
    var sortSelect = document.getElementById('petSortSelect');
    var resetBtn = document.getElementById('resetPetFiltersBtn');
    var resultsCount = document.getElementById('petsResultsCount');

    var openPostBtn = document.getElementById('openPostPetBtn');
    var postModal = document.getElementById('postPetModal');
    var closePostBtn = document.getElementById('closePostPetModal');
    var postForm = document.getElementById('postPetForm');

    var currentUser = global.PetPalAuth.getCurrentUser();
    if (openPostBtn) {
      if (currentUser && (currentUser.role === 'owner' || currentUser.role === 'seller' || currentUser.role === 'admin')) {
        openPostBtn.classList.remove('hidden');
      } else {
        openPostBtn.classList.add('hidden');
      }
    }

    function populateCities() {
      if (!cityFilter) return;
      var pets = getData('pets', []).filter(function (p) { return p.status === 'Approved'; });
      var seen = {};
      var cities = [];
      pets.forEach(function (p) {
        if (p.city && !seen[p.city]) {
          seen[p.city] = true;
          cities.push(p.city);
        }
      });
      cities.sort();
      var currentVal = cityFilter.value;
      cityFilter.innerHTML = '<option value="all">All Cities</option>' +
        cities.map(function (c) {
          return '<option value="' + global.PetPalStorage.escapeHtml(c) + '">' + global.PetPalStorage.escapeHtml(c) + '</option>';
        }).join('');
      if (currentVal && seen[currentVal]) {
        cityFilter.value = currentVal;
      }
    }

    function applyFilters() {
      var pets = getData('pets', []).filter(function (p) {
        return p.status === 'Approved';
      });

      var q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      var type = typeFilter ? typeFilter.value : 'all';
      var age = ageFilter ? ageFilter.value : 'all';
      var city = cityFilter ? cityFilter.value : 'all';
      var price = priceFilter ? priceFilter.value : 'all';
      var sort = sortSelect ? sortSelect.value : 'newest';

      var filtered = pets.filter(function (p) {
        if (q) {
          var hay = (p.name + ' ' + p.breed + ' ' + p.city + ' ' + p.type).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        if (type !== 'all' && p.type !== type) return false;
        if (city !== 'all' && p.city !== city) return false;

        var numAge = Number(p.age) || 0;
        if (age === 'young' && numAge >= 1) return false;
        if (age === 'adult' && (numAge < 1 || numAge >= 5)) return false;
        if (age === 'senior' && numAge < 5) return false;

        var numPrice = Number(p.price) || 0;
        if (price === 'free' && numPrice > 0) return false;
        if (price === 'under200' && (numPrice === 0 || numPrice >= 200)) return false;
        if (price === '200to500' && (numPrice < 200 || numPrice > 500)) return false;
        if (price === 'over500' && numPrice <= 500) return false;

        return true;
      });

      filtered.sort(function (a, b) {
        if (sort === 'price_asc') return (Number(a.price) || 0) - (Number(b.price) || 0);
        if (sort === 'price_desc') return (Number(b.price) || 0) - (Number(a.price) || 0);
        if (sort === 'age_asc') return (Number(a.age) || 0) - (Number(b.age) || 0);
        if (sort === 'name_asc') return String(a.name).localeCompare(String(b.name));
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });

      if (resultsCount) {
        resultsCount.textContent = 'Showing ' + filtered.length + ' available pet' + (filtered.length === 1 ? '' : 's');
      }

      if (!filtered.length) {
        grid.innerHTML =
          '<div class="empty-state card grid-full">' +
          '  <div class="empty-icon">🐾</div>' +
          '  <h3>No pets found</h3>' +
          '  <p>Try adjusting your search or filter criteria to discover more companions.</p>' +
          '  <button type="button" id="emptyResetPetsBtn" class="btn btn-primary btn-sm">Clear Filters</button>' +
          '</div>';
        var emptyReset = document.getElementById('emptyResetPetsBtn');
        if (emptyReset) {
          emptyReset.addEventListener('click', resetAllFilters);
        }
        return;
      }

      grid.innerHTML = filtered.map(createPetCardHtml).join('');
    }

    function resetAllFilters() {
      if (searchInput) searchInput.value = '';
      if (typeFilter) typeFilter.value = 'all';
      if (ageFilter) ageFilter.value = 'all';
      if (cityFilter) cityFilter.value = 'all';
      if (priceFilter) priceFilter.value = 'all';
      if (sortSelect) sortSelect.value = 'newest';
      applyFilters();
    }

    [searchInput, typeFilter, ageFilter, cityFilter, priceFilter, sortSelect].forEach(function (el) {
      if (!el) return;
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', applyFilters);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', resetAllFilters);
    }

    // Post Pet Modal for Pet Owners / Admins
    if (openPostBtn && postModal) {
      openPostBtn.addEventListener('click', function () {
        postModal.classList.remove('hidden');
      });
    }
    if (closePostBtn && postModal) {
      closePostBtn.addEventListener('click', function () {
        postModal.classList.add('hidden');
      });
    }
    if (postModal) {
      postModal.addEventListener('click', function (e) {
        if (e.target === postModal) postModal.classList.add('hidden');
      });
    }

    var listingTypeSelect = document.getElementById('postPetListingType');
    var priceInput = document.getElementById('postPetPrice');
    if (listingTypeSelect && priceInput) {
      listingTypeSelect.addEventListener('change', function () {
        if (listingTypeSelect.value === 'Adoption') {
          priceInput.value = '0';
        }
      });
    }

    if (postForm) {
      postForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!currentUser || (currentUser.role !== 'owner' && currentUser.role !== 'seller' && currentUser.role !== 'admin')) {
          global.PetPalLayout.showToast('Only Pet Owners, Sellers, or Admins can post a pet.', 'error');
          return;
        }

        var name = document.getElementById('postPetName').value.trim();
        var type = document.getElementById('postPetType').value;
        var breed = document.getElementById('postPetBreed').value.trim();
        var ageVal = parseFloat(document.getElementById('postPetAge').value);
        var listingType = document.getElementById('postPetListingType').value;
        var priceVal = parseFloat(document.getElementById('postPetPrice').value) || 0;
        var city = document.getElementById('postPetCity').value.trim();
        var gender = document.getElementById('postPetGender').value;
        var vaccinated = document.getElementById('postPetVaccinated').checked;
        var traitsRaw = document.getElementById('postPetTraits').value.trim();
        var image = document.getElementById('postPetImage').value.trim();
        var description = document.getElementById('postPetDesc').value.trim();

        if (!name || !breed || isNaN(ageVal) || !city || !description) {
          global.PetPalLayout.showToast('Please fill in all required pet listing fields.', 'error');
          return;
        }

        var characteristics = traitsRaw
          ? traitsRaw.split(',').map(function (t) { return t.trim(); }).filter(Boolean)
          : ['Friendly', 'Healthy'];

        var initialStatus = currentUser.role === 'admin' ? 'Approved' : 'Pending';

        addItem('pets', {
          id: generateId('pet'),
          name: name,
          type: type,
          breed: breed,
          age: ageVal,
          ageLabel: ageVal + (ageVal === 1 ? ' year' : ' years'),
          price: listingType === 'Adoption' ? 0 : priceVal,
          listingType: listingType,
          city: city,
          gender: gender,
          vaccinated: vaccinated,
          characteristics: characteristics,
          description: description,
          image: image || 'https://placehold.co/600x400/fff0e8/ff7a45?text=' + encodeURIComponent(name),
          status: initialStatus,
          ownerId: currentUser.id,
          ownerName: currentUser.name
        });

        if (initialStatus === 'Pending' && global.PetPalNotifications) {
          var admins = getData('users', []).filter(function (u) { return u.role === 'admin'; });
          admins.forEach(function (adm) {
            global.PetPalNotifications.createNotification({
              userId: adm.id,
              title: 'New Pet Pending Approval',
              message: name + ' (' + breed + ') was submitted by ' + currentUser.name + ' for review.',
              type: 'info',
              link: 'admin-dashboard.html'
            });
          });
        }

        postForm.reset();
        postModal.classList.add('hidden');
        populateCities();
        applyFilters();
        if (initialStatus === 'Pending') {
          global.PetPalLayout.showToast(name + ' submitted for admin approval! It will appear publicly once approved.', 'info');
        } else {
          global.PetPalLayout.showToast(name + ' has been listed in the marketplace!', 'success');
        }
      });
    }

    populateCities();
    applyFilters();
  }

  function initPetDetailPage() {
    var container = document.getElementById('petDetailContainer');
    if (!container) return;

    var params = new URLSearchParams(window.location.search);
    var petId = params.get('id');
    var pets = getData('pets', []);
    var currentUser = global.PetPalAuth.getCurrentUser();
    var pet = petId
      ? pets.find(function (p) { return p.id === petId; })
      : pets.find(function (p) { return p.status === 'Approved'; });

    var canViewUnapproved = currentUser && pet && (currentUser.role === 'admin' || currentUser.id === pet.ownerId);

    if (!pet || (pet.status !== 'Approved' && pet.status !== 'Adopted' && !canViewUnapproved)) {
      container.innerHTML =
        '<div class="empty-state card">' +
        '  <div class="empty-icon">🐾</div>' +
        '  <h2>Pet Listing Unavailable</h2>' +
        '  <p>This pet listing is either pending admin review or no longer available.</p>' +
        '  <a href="pets.html" class="btn btn-primary">Back to Pets</a>' +
        '</div>';
      return;
    }

    var esc = global.PetPalStorage.escapeHtml;
    var priceText = global.PetPalStorage.formatPrice(pet.price, true);
    var statusClass = pet.status === 'Approved' ? 'badge-available' : (pet.status === 'Pending' ? 'badge-pending' : 'badge-danger');
    var ageText = pet.ageLabel || (pet.age + ' years');
    var traitsHtml = (pet.characteristics || []).map(function (trait) {
      return '<span class="trait-pill">' + esc(trait) + '</span>';
    }).join('');

    container.innerHTML =
      '<div class="breadcrumb"><a href="pets.html">← Back to Browse Pets</a></div>' +
      '<div class="detail-grid">' +
      '  <div class="card detail-media">' +
      '    <img src="' + esc(pet.image) + '" alt="' + esc(pet.name) + '" class="detail-img">' +
      '  </div>' +
      '  <div class="card detail-info">' +
      '    <div class="detail-badges">' +
      '      <span class="badge ' + statusClass + '">' + esc(pet.status) + '</span>' +
      '      <span class="badge badge-type">' + esc(pet.type) + '</span>' +
      '      <span class="badge badge-info">' + esc(pet.listingType || (pet.price > 0 ? 'Sale' : 'Adoption')) + '</span>' +
      '    </div>' +
      '    <div class="detail-title-row">' +
      '      <h1>' + esc(pet.name) + '</h1>' +
      '      <div class="detail-price">' + esc(priceText) + '</div>' +
      '    </div>' +
      '    <p class="detail-breed">' + esc(pet.breed) + '</p>' +
      '    <div class="detail-specs">' +
      '      <div class="spec-box"><span>Age</span><strong>' + esc(ageText) + '</strong></div>' +
      '      <div class="spec-box"><span>Gender</span><strong>' + esc(pet.gender || 'Unknown') + '</strong></div>' +
      '      <div class="spec-box"><span>City</span><strong>' + esc(pet.city) + '</strong></div>' +
      '      <div class="spec-box"><span>Vaccinated</span><strong>' + (pet.vaccinated ? 'Yes ✓' : 'Pending') + '</strong></div>' +
      '    </div>' +
      '    <div class="detail-section">' +
      '      <h3>Breed Characteristics</h3>' +
      '      <div class="traits-list">' + (traitsHtml || '<span class="trait-pill">Friendly</span>') + '</div>' +
      '    </div>' +
      '    <div class="detail-section">' +
      '      <h3>About ' + esc(pet.name) + '</h3>' +
      '      <p>' + esc(pet.description) + '</p>' +
      '      <p class="text-muted text-sm">Listed by: <strong>' + esc(pet.ownerName || 'Verified Pet Owner') + '</strong></p>' +
      '    </div>' +
      '    <div class="detail-cta">' +
      (pet.status === 'Approved'
        ? '<a href="adopt.html?petId=' + encodeURIComponent(pet.id) + '" class="btn btn-primary btn-lg">Apply to Adopt / Request</a>'
        : '<button type="button" class="btn btn-secondary btn-lg" disabled>' + esc(pet.status) + '</button>') +
      '    </div>' +
      '  </div>' +
      '</div>' +
      '<div class="card contact-owner-card">' +
      '  <h2>Contact Owner about ' + esc(pet.name) + '</h2>' +
      '  <p class="text-muted">Have a question about ' + esc(pet.name) + '’s habits, diet, or schedule? Send a direct inquiry.</p>' +
      '  <form id="contactOwnerForm" class="form-grid">' +
      '    <div class="form-group">' +
      '      <label for="contactName">Your Name</label>' +
      '      <input type="text" id="contactName" required value="' + esc(currentUser ? currentUser.name : '') + '" placeholder="Jane Doe">' +
      '    </div>' +
      '    <div class="form-group">' +
      '      <label for="contactEmail">Your Email</label>' +
      '      <input type="email" id="contactEmail" required value="' + esc(currentUser ? currentUser.email : '') + '" placeholder="jane@example.com">' +
      '    </div>' +
      '    <div class="form-group">' +
      '      <label for="contactPhone">Phone Number</label>' +
      '      <input type="tel" id="contactPhone" required value="' + esc(currentUser ? currentUser.phone : '') + '" placeholder="555-0199">' +
      '    </div>' +
      '    <div class="form-group form-full">' +
      '      <label for="contactMessage">Message</label>' +
      '      <textarea id="contactMessage" rows="3" required placeholder="Hi! I would love to learn more about ' + esc(pet.name) + '..."></textarea>' +
      '    </div>' +
      '    <div class="form-full">' +
      '      <button type="submit" class="btn btn-primary">Send Message to Owner</button>' +
      '    </div>' +
      '  </form>' +
      '</div>';

    var contactForm = document.getElementById('contactOwnerForm');
    if (contactForm) {
      contactForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var senderName = document.getElementById('contactName').value.trim();
        var senderEmail = document.getElementById('contactEmail').value.trim();
        var senderPhone = document.getElementById('contactPhone').value.trim();
        var message = document.getElementById('contactMessage').value.trim();

        if (!senderName || !senderEmail || !message) {
          global.PetPalLayout.showToast('Please fill out your name, email, and message.', 'error');
          return;
        }

        addItem('inquiries', {
          id: generateId('inq'),
          petId: pet.id,
          petName: pet.name,
          ownerId: pet.ownerId || 'user_owner_1',
          senderName: senderName,
          senderEmail: senderEmail,
          senderPhone: senderPhone,
          message: message
        });

        if (global.PetPalNotifications && pet.ownerId) {
          global.PetPalNotifications.createNotification({
            userId: pet.ownerId,
            title: 'New Inquiry for ' + pet.name,
            message: senderName + ' (' + senderEmail + ') sent: "' + message.slice(0, 70) + '"',
            type: 'info',
            link: 'owner-dashboard.html'
          });
        }

        contactForm.reset();
        global.PetPalLayout.showToast('Your message has been sent to ' + (pet.ownerName || 'the owner') + '!', 'success');
      });
    }
  }

  function initAdoptPage() {
    var form = document.getElementById('adoptionForm');
    if (!form) return;

    var user = global.PetPalAuth.requireAuth(['adopter', 'owner', 'seller', 'admin']);
    if (!user) return;

    var petSelect = document.getElementById('adoptPetSelect');
    var nameInput = document.getElementById('adoptApplicantName');
    var emailInput = document.getElementById('adoptApplicantEmail');
    var phoneInput = document.getElementById('adoptPhone');
    var cityInput = document.getElementById('adoptCity');
    var housingInput = document.getElementById('adoptHousing');
    var expInput = document.getElementById('adoptExperience');
    var reasonInput = document.getElementById('adoptReason');
    var requestsList = document.getElementById('myAdoptionRequestsList');

    if (nameInput && !nameInput.value) nameInput.value = user.name || '';
    if (emailInput && !emailInput.value) emailInput.value = user.email || '';
    if (phoneInput && !phoneInput.value) phoneInput.value = user.phone || '';
    if (cityInput && !cityInput.value) cityInput.value = user.city || '';

    var params = new URLSearchParams(window.location.search);
    var preselectedId = params.get('petId');

    function populatePetDropdown() {
      var availablePets = getData('pets', []).filter(function (p) {
        return p.status === 'Approved';
      });
      var esc = global.PetPalStorage.escapeHtml;
      if (!availablePets.length) {
        petSelect.innerHTML = '<option value="">No pets currently available</option>';
        return;
      }
      petSelect.innerHTML = '<option value="">-- Select a pet --</option>' +
        availablePets.map(function (p) {
          var selected = preselectedId && p.id === preselectedId ? ' selected' : '';
          return '<option value="' + esc(p.id) + '"' + selected + '>' +
            esc(p.name) + ' (' + esc(p.breed) + ' - ' + global.PetPalStorage.formatPrice(p.price, true) + ')</option>';
        }).join('');
    }

    function renderMyRequests() {
      if (!requestsList) return;
      var all = getData('adoptions', []);
      var mine = user.role === 'admin'
        ? all
        : all.filter(function (r) { return r.applicantId === user.id; });

      var esc = global.PetPalStorage.escapeHtml;
      if (!mine.length) {
        requestsList.innerHTML =
          '<div class="empty-state card">' +
          '  <div class="empty-icon">📋</div>' +
          '  <h3>No adoption requests yet</h3>' +
          '  <p>Submit the application form to apply for a pet and track status updates here.</p>' +
          '</div>';
        return;
      }

      requestsList.innerHTML = mine.map(function (req) {
        var badgeClass = req.status === 'Approved' ? 'badge-approved' : (req.status === 'Rejected' ? 'badge-rejected' : 'badge-pending');
        return (
          '<div class="card request-item">' +
          '  <div class="request-item-left">' +
          '    <img src="' + esc(req.petImage || '') + '" alt="' + esc(req.petName) + '" class="thumb-img">' +
          '    <div>' +
          '      <h4>' + esc(req.petName) + '</h4>' +
          '      <p class="text-sm text-muted">Applicant: ' + esc(req.applicantName) + ' • ' + esc(req.city) + ' • ' + global.PetPalStorage.formatDate(req.createdAt) + '</p>' +
          '      <p class="text-sm">' + esc(req.reason) + '</p>' +
          '    </div>' +
          '  </div>' +
          '  <div class="request-item-right">' +
          '    <span class="badge ' + badgeClass + '">' + esc(req.status) + '</span>' +
          '  </div>' +
          '</div>'
        );
      }).join('');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var petId = petSelect.value;
      if (!petId) {
        global.PetPalLayout.showToast('Please select a pet to apply for.', 'error');
        return;
      }

      var pet = getData('pets', []).find(function (p) { return p.id === petId; });
      if (!pet || pet.status !== 'Approved') {
        global.PetPalLayout.showToast('This pet is not currently available for adoption.', 'error');
        populatePetDropdown();
        return;
      }

      var applicantName = nameInput.value.trim();
      var applicantEmail = emailInput.value.trim();
      var phone = phoneInput.value.trim();
      var city = cityInput.value.trim();
      var housing = housingInput.value;
      var experience = expInput.value.trim();
      var reason = reasonInput.value.trim();

      if (!applicantName || !applicantEmail || !phone || !city || !reason) {
        global.PetPalLayout.showToast('Please fill out all required application fields.', 'error');
        return;
      }

      var existingPending = getData('adoptions', []).some(function (r) {
        return r.petId === pet.id && r.applicantId === user.id && r.status === 'Pending';
      });
      if (existingPending) {
        global.PetPalLayout.showToast('You already have a pending request for ' + pet.name + '.', 'warning');
        return;
      }

      addItem('adoptions', {
        id: generateId('adopt'),
        petId: pet.id,
        petName: pet.name,
        petImage: pet.image,
        applicantId: user.id,
        applicantName: applicantName,
        applicantEmail: applicantEmail,
        phone: phone,
        city: city,
        housing: housing,
        experience: experience,
        reason: reason,
        ownerId: pet.ownerId || 'user_owner_1',
        status: 'Pending'
      });

      // Notify admins and pet owner
      if (global.PetPalNotifications) {
        var admins = getData('users', []).filter(function (u) { return u.role === 'admin'; });
        admins.forEach(function (adm) {
          global.PetPalNotifications.createNotification({
            userId: adm.id,
            title: 'New Adoption Request',
            message: applicantName + ' applied to adopt ' + pet.name + '. Review in Admin Panel.',
            type: 'info',
            link: 'admin-dashboard.html'
          });
        });

        if (pet.ownerId && pet.ownerId !== user.id) {
          global.PetPalNotifications.createNotification({
            userId: pet.ownerId,
            title: 'Adoption Application Received',
            message: applicantName + ' submitted an adoption request for ' + pet.name + '.',
            type: 'info',
            link: 'owner-dashboard.html'
          });
        }

        global.PetPalNotifications.createNotification({
          userId: user.id,
          title: 'Adoption Request Submitted',
          message: 'Your application for ' + pet.name + ' is now Pending review.',
          type: 'success',
          link: 'adopt.html'
        });
      }

      reasonInput.value = '';
      expInput.value = '';
      renderMyRequests();
      global.PetPalLayout.showToast('Adoption application submitted for ' + pet.name + '!', 'success');
    });

    populatePetDropdown();
    renderMyRequests();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHomeFeaturedPets();
    initPetsMarketplace();
    initPetDetailPage();
    initAdoptPage();
  });

  global.PetPalPets = {
    createPetCardHtml: createPetCardHtml
  };
})(window);
