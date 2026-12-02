/**
 * PetPal - Pet Owner Dashboard
 */

(function (global) {
  'use strict';

  function initOwnerDashboard() {
    var root = document.getElementById('ownerDashboardRoot');
    if (!root) return;

    var user = global.PetPalAuth.requireAuth(['owner', 'seller', 'admin']);
    if (!user) return;

    var esc = global.PetPalStorage.escapeHtml;
    var welcomeEl = document.getElementById('ownerWelcomeName');
    if (welcomeEl) welcomeEl.textContent = user.name;

    var resubmitModal = document.getElementById('ownerResubmitModal');
    var closeResubmitBtn = document.getElementById('closeOwnerResubmitModal');
    var resubmitForm = document.getElementById('ownerResubmitForm');
    var rejectionBanner = document.getElementById('ownerRejectionBanner');

    // Sidebar section switcher
    var sideLinks = document.querySelectorAll('[data-owner-tab]');
    var sections = document.querySelectorAll('[data-owner-section]');

    sideLinks.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.getAttribute('data-owner-tab');
        sideLinks.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        sections.forEach(function (sec) {
          if (tab === 'overview' || sec.getAttribute('data-owner-section') === tab) {
            sec.classList.remove('hidden');
          } else {
            sec.classList.add('hidden');
          }
        });
      });
    });

    function renderOwnerDashboard() {
      var myHealthPets = getData('health_pets', []).filter(function (p) { return p.ownerId === user.id; });
      var myListings = getData('pets', []).filter(function (p) { return p.ownerId === user.id; });
      var myListingIds = myListings.map(function (p) { return p.id; });

      var allAdoptions = getData('adoptions', []);
      var myAdoptions = allAdoptions.filter(function (a) {
        return a.applicantId === user.id || a.ownerId === user.id || myListingIds.indexOf(a.petId) !== -1;
      });

      var myAppointments = getData('appointments', []).filter(function (a) {
        return a.userId === user.id && a.status !== 'Cancelled';
      });

      var myOrders = getData('orders', []).filter(function (o) { return o.userId === user.id; });
      var myLostFound = getData('lostfound', []).filter(function (lf) { return lf.userId === user.id; });
      var myInquiries = getData('inquiries', []).filter(function (inq) { return inq.ownerId === user.id; });

      // Calculate vaccination alerts
      var vacAlerts = [];
      myHealthPets.forEach(function (pet) {
        (pet.vaccinations || []).forEach(function (vac) {
          if (!vac.nextDue || !global.PetPalHealth) return;
          var st = global.PetPalHealth.getDueStatus(vac.nextDue);
          if (st.overdue || st.cls === 'badge-pending') {
            vacAlerts.push({
              petName: pet.name,
              vaccine: vac.vaccine,
              nextDue: vac.nextDue,
              status: st
            });
          }
        });
      });

      // Populate stat cards
      var statPets = document.getElementById('statOwnerPets');
      var statListings = document.getElementById('statOwnerListings');
      var statAppts = document.getElementById('statOwnerAppts');
      var statAlerts = document.getElementById('statOwnerAlerts');
      if (statPets) statPets.textContent = String(myHealthPets.length);
      if (statListings) statListings.textContent = String(myListings.length);
      if (statAppts) statAppts.textContent = String(myAppointments.length);
      if (statAlerts) statAlerts.textContent = String(vacAlerts.length);

      // 1. Vaccination Due Alerts
      var alertsEl = document.getElementById('ownerVacAlertsList');
      if (alertsEl) {
        if (!vacAlerts.length) {
          alertsEl.innerHTML = '<p class="text-muted">All pet vaccinations are up to date! 🎉</p>';
        } else {
          alertsEl.innerHTML = vacAlerts.map(function (al) {
            return (
              '<div class="alert-row ' + (al.status.overdue ? 'row-overdue' : 'row-due-soon') + '">' +
              '  <div>' +
              '    <strong>' + esc(al.petName) + '</strong> — ' + esc(al.vaccine) +
              '    <span class="text-sm text-muted"> (Due: ' + global.PetPalStorage.formatDate(al.nextDue) + ')</span>' +
              '  </div>' +
              '  <div class="alert-row-actions">' +
              '    <span class="badge ' + al.status.cls + '">' + esc(al.status.label) + '</span>' +
              '    <a href="vets.html" class="btn btn-sm btn-outline">Book Vet</a>' +
              '  </div>' +
              '</div>'
            );
          }).join('');
        }
      }

      // 2. My Health Pet Profiles
      var petsEl = document.getElementById('ownerHealthPetsList');
      if (petsEl) {
        if (!myHealthPets.length) {
          petsEl.innerHTML = '<p class="text-muted">No pet health profiles yet. <a href="health.html">Add your first pet →</a></p>';
        } else {
          petsEl.innerHTML = '<div class="mini-cards-grid">' + myHealthPets.map(function (p) {
            return (
              '<div class="mini-pet-card">' +
              '  <img src="' + esc(p.image || '') + '" alt="' + esc(p.name) + '" class="thumb-img">' +
              '  <div>' +
              '    <h4>' + esc(p.name) + '</h4>' +
              '    <p class="text-sm text-muted">' + esc(p.breed) + ' • ' + esc(p.age) + '</p>' +
              '    <p class="text-xs text-muted">' + (p.vaccinations || []).length + ' vaccine(s) logged</p>' +
              '  </div>' +
              '</div>'
            );
          }).join('') + '</div>';
        }
      }

      // 3. My Marketplace Listings
      var listingsEl = document.getElementById('ownerListingsTable');
      if (listingsEl) {
        if (!myListings.length) {
          listingsEl.innerHTML = '<p class="text-muted">You haven’t posted any pets for sale or adoption yet.</p>';
        } else {
          listingsEl.innerHTML =
            '<div class="table-wrap"><table class="data-table">' +
            '<thead><tr><th>Pet</th><th>Breed</th><th>Price</th><th>Status</th><th>Action</th></tr></thead>' +
            '<tbody>' +
            myListings.map(function (p) {
              var badge = p.status === 'Approved'
                ? 'badge-approved'
                : (p.status === 'Pending' ? 'badge-pending' : (p.status === 'Rejected' ? 'badge-rejected' : 'badge-info'));
              var reasonHtml = p.status === 'Rejected' && p.rejectionReason
                ? '<div class="text-xs text-danger" style="margin-top:4px;">Reason: ' + esc(p.rejectionReason) + '</div>'
                : '';
              return (
                '<tr>' +
                '  <td><a href="pet-detail.html?id=' + encodeURIComponent(p.id) + '"><strong>' + esc(p.name) + '</strong></a>' + reasonHtml + '</td>' +
                '  <td>' + esc(p.breed) + '</td>' +
                '  <td>' + global.PetPalStorage.formatPrice(p.price, true) + '</td>' +
                '  <td><span class="badge ' + badge + '">' + esc(p.status) + '</span></td>' +
                '  <td class="table-actions">' +
                (p.status === 'Rejected'
                  ? '<button type="button" class="btn btn-sm btn-primary js-resubmit-pet" data-id="' + esc(p.id) + '">Edit &amp; Resubmit</button>'
                  : '') +
                '    <button type="button" class="btn btn-sm btn-danger-outline js-del-listing" data-id="' + esc(p.id) + '">Delete</button>' +
                '  </td>' +
                '</tr>'
              );
            }).join('') +
            '</tbody></table></div>';
        }
      }

      // 4. My Adoption Requests & Inquiries
      var adoptEl = document.getElementById('ownerAdoptionsList');
      if (adoptEl) {
        if (!myAdoptions.length && !myInquiries.length) {
          adoptEl.innerHTML = '<p class="text-muted">No adoption requests or owner inquiries yet.</p>';
        } else {
          var reqHtml = myAdoptions.map(function (r) {
            var badge = r.status === 'Approved' ? 'badge-approved' : (r.status === 'Rejected' ? 'badge-rejected' : 'badge-pending');
            var roleTag = r.applicantId === user.id ? 'My Application' : 'Incoming Request';
            return (
              '<div class="list-row-item">' +
              '  <div>' +
              '    <strong>' + esc(r.petName) + '</strong> <span class="badge badge-info">' + roleTag + '</span>' +
              '    <p class="text-sm text-muted">Applicant: ' + esc(r.applicantName) + ' (' + esc(r.city) + ')</p>' +
              '  </div>' +
              '  <span class="badge ' + badge + '">' + esc(r.status) + '</span>' +
              '</div>'
            );
          }).join('');

          var inqHtml = myInquiries.map(function (inq) {
            return (
              '<div class="list-row-item">' +
              '  <div>' +
              '    <strong>Inquiry for ' + esc(inq.petName) + '</strong>' +
              '    <p class="text-sm text-muted">From ' + esc(inq.senderName) + ' (' + esc(inq.senderEmail) + '): "' + esc(inq.message) + '"</p>' +
              '  </div>' +
              '  <span class="badge badge-info">Message</span>' +
              '</div>'
            );
          }).join('');

          adoptEl.innerHTML = reqHtml + inqHtml;
        }
      }

      // 5. Upcoming Appointments
      var apptsEl = document.getElementById('ownerApptsList');
      if (apptsEl) {
        if (!myAppointments.length) {
          apptsEl.innerHTML = '<p class="text-muted">No upcoming vet appointments. <a href="vets.html">Book a vet →</a></p>';
        } else {
          apptsEl.innerHTML = myAppointments.map(function (a) {
            return (
              '<div class="list-row-item">' +
              '  <div>' +
              '    <strong>' + esc(a.vetName) + '</strong> — ' + esc(a.petName) +
              '    <p class="text-sm text-muted">' + global.PetPalStorage.formatDate(a.date) + ' at ' + esc(a.timeSlot) + ' • ' + esc(a.clinic) + '</p>' +
              '  </div>' +
              '  <div class="alert-row-actions">' +
              '    <span class="badge badge-approved">' + esc(a.status) + '</span>' +
              '    <button type="button" class="btn btn-sm btn-danger-outline js-cancel-owner-appt" data-id="' + esc(a.id) + '">Cancel</button>' +
              '  </div>' +
              '</div>'
            );
          }).join('');
        }
      }

      // 6. My Orders
      var ordersEl = document.getElementById('ownerOrdersList');
      if (ordersEl) {
        if (!myOrders.length) {
          ordersEl.innerHTML = '<p class="text-muted">No shop orders placed yet. <a href="products.html">Visit Pet Shop →</a></p>';
        } else {
          ordersEl.innerHTML = myOrders.map(function (o) {
            var cls = global.PetPalShop ? global.PetPalShop.getOrderBadgeClass(o.status) : 'badge-pending';
            return (
              '<div class="list-row-item">' +
              '  <div>' +
              '    <strong>Order #' + esc(o.id) + '</strong>' +
              '    <p class="text-sm text-muted">' + (o.items || []).length + ' item(s) • ' + global.PetPalStorage.formatDate(o.createdAt) + ' • $' + Number(o.total).toFixed(2) + '</p>' +
              '  </div>' +
              '  <span class="badge ' + cls + '">' + esc(o.status) + '</span>' +
              '</div>'
            );
          }).join('');
        }
      }

      // 7. My Lost & Found Posts
      var lfEl = document.getElementById('ownerLostFoundList');
      if (lfEl) {
        if (!myLostFound.length) {
          lfEl.innerHTML = '<p class="text-muted">No lost or found posts created by you.</p>';
        } else {
          lfEl.innerHTML = myLostFound.map(function (lf) {
            var cls = lf.status === 'Resolved' ? 'badge-approved' : (lf.status === 'Lost' ? 'badge-rejected' : 'badge-info');
            return (
              '<div class="list-row-item">' +
              '  <div>' +
              '    <strong>' + esc(lf.petName) + '</strong> (' + esc(lf.city) + ')' +
              '    <p class="text-sm text-muted">' + esc(lf.description) + '</p>' +
              '  </div>' +
              '  <div class="alert-row-actions">' +
              '    <span class="badge ' + cls + '">' + esc(lf.status) + '</span>' +
              (lf.status !== 'Resolved'
                ? '<button type="button" class="btn btn-sm btn-success js-resolve-owner-lf" data-id="' + esc(lf.id) + '">Mark Resolved</button>'
                : '') +
              '  </div>' +
              '</div>'
            );
          }).join('');
        }
      }
    }

    root.addEventListener('click', function (e) {
      var resubmitBtn = e.target.closest('.js-resubmit-pet');
      if (resubmitBtn && resubmitModal) {
        var pid = resubmitBtn.getAttribute('data-id');
        var pet = getData('pets', []).find(function (item) { return item.id === pid; });
        if (!pet) return;
        document.getElementById('resubmitPetId').value = pet.id;
        document.getElementById('resubmitPetName').value = pet.name;
        document.getElementById('resubmitPetType').value = pet.type;
        document.getElementById('resubmitPetBreed').value = pet.breed;
        document.getElementById('resubmitPetAge').value = pet.age;
        document.getElementById('resubmitPetPrice').value = pet.price;
        document.getElementById('resubmitPetCity').value = pet.city;
        document.getElementById('resubmitPetImage').value = pet.image || '';
        document.getElementById('resubmitPetDesc').value = pet.description || '';
        if (rejectionBanner) {
          if (pet.rejectionReason) {
            rejectionBanner.textContent = 'Rejection Reason: ' + pet.rejectionReason;
            rejectionBanner.classList.remove('hidden');
          } else {
            rejectionBanner.classList.add('hidden');
          }
        }
        resubmitModal.classList.remove('hidden');
        return;
      }

      var delListing = e.target.closest('.js-del-listing');
      if (delListing) {
        deleteItem('pets', delListing.getAttribute('data-id'));
        global.PetPalLayout.showToast('Pet listing removed.', 'info');
        renderOwnerDashboard();
        return;
      }

      var cancelAppt = e.target.closest('.js-cancel-owner-appt');
      if (cancelAppt) {
        updateItem('appointments', cancelAppt.getAttribute('data-id'), { status: 'Cancelled' });
        global.PetPalLayout.showToast('Appointment cancelled.', 'info');
        renderOwnerDashboard();
        return;
      }

      var resolveLf = e.target.closest('.js-resolve-owner-lf');
      if (resolveLf) {
        updateItem('lostfound', resolveLf.getAttribute('data-id'), { status: 'Resolved' });
        global.PetPalLayout.showToast('Post marked as Resolved!', 'success');
        renderOwnerDashboard();
      }
    });

    if (closeResubmitBtn && resubmitModal) {
      closeResubmitBtn.addEventListener('click', function () {
        resubmitModal.classList.add('hidden');
      });
    }
    if (resubmitModal) {
      resubmitModal.addEventListener('click', function (e) {
        if (e.target === resubmitModal) resubmitModal.classList.add('hidden');
      });
    }
    if (resubmitForm) {
      resubmitForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var pid = document.getElementById('resubmitPetId').value;
        var ageNum = parseFloat(document.getElementById('resubmitPetAge').value) || 1;
        var priceNum = parseFloat(document.getElementById('resubmitPetPrice').value) || 0;
        var name = document.getElementById('resubmitPetName').value.trim();

        updateItem('pets', pid, {
          name: name,
          type: document.getElementById('resubmitPetType').value,
          breed: document.getElementById('resubmitPetBreed').value.trim(),
          age: ageNum,
          ageLabel: ageNum + (ageNum === 1 ? ' year' : ' years'),
          price: priceNum,
          listingType: priceNum === 0 ? 'Adoption' : 'Sale',
          city: document.getElementById('resubmitPetCity').value.trim(),
          image: document.getElementById('resubmitPetImage').value.trim() || 'https://placehold.co/600x400/fff0e8/ff7a45?text=' + encodeURIComponent(name),
          description: document.getElementById('resubmitPetDesc').value.trim(),
          status: 'Pending',
          rejectionReason: ''
        });

        if (global.PetPalNotifications) {
          var admins = getData('users', []).filter(function (u) { return u.role === 'admin'; });
          admins.forEach(function (adm) {
            global.PetPalNotifications.createNotification({
              userId: adm.id,
              title: 'Resubmitted Pet Pending Approval',
              message: name + ' was updated and resubmitted by ' + user.name + '.',
              type: 'info',
              link: 'admin-dashboard.html'
            });
          });
        }

        resubmitModal.classList.add('hidden');
        global.PetPalLayout.showToast(name + ' resubmitted for admin approval!', 'success');
        renderOwnerDashboard();
      });
    }

    renderOwnerDashboard();
  }

  document.addEventListener('DOMContentLoaded', initOwnerDashboard);
})(window);
