/**
 * PetPal - Admin Dashboard (Moderation, Pet Approvals, User Management, Chart & CRUD)
 */

(function (global) {
  'use strict';

  function drawAdminBarChart(canvas, metrics) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var width = canvas.parentElement ? canvas.parentElement.clientWidth - 24 : 640;
    width = Math.max(300, Math.min(820, width));
    var height = 260;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    var padTop = 28;
    var padBottom = 42;
    var padLeft = 36;
    var padRight = 20;
    var chartW = width - padLeft - padRight;
    var chartH = height - padTop - padBottom;

    var maxVal = Math.max.apply(
      null,
      metrics.map(function (m) { return m.value; }).concat([5])
    );

    ctx.strokeStyle = '#f0e6dc';
    ctx.lineWidth = 1;
    ctx.font = '11px Poppins, sans-serif';
    ctx.fillStyle = '#7a6f67';
    for (var i = 0; i <= 4; i++) {
      var y = padTop + chartH - (chartH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      var tickVal = Math.round((maxVal * i) / 4);
      ctx.fillText(String(tickVal), 6, y + 4);
    }

    var slotW = chartW / metrics.length;
    var barW = Math.min(48, slotW * 0.56);

    metrics.forEach(function (item, idx) {
      var barH = maxVal > 0 ? (item.value / maxVal) * chartH : 0;
      var x = padLeft + idx * slotW + (slotW - barW) / 2;
      var y = padTop + chartH - barH;

      var radius = Math.min(8, barH / 2);
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.moveTo(x, padTop + chartH);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.lineTo(x + barW - radius, y);
      ctx.quadraticCurveTo(x + barW, y, x + barW, y + radius);
      ctx.lineTo(x + barW, padTop + chartH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#2d2520';
      ctx.font = '600 12px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(item.value), x + barW / 2, y - 8);

      ctx.fillStyle = '#5c524b';
      ctx.font = '11px Poppins, sans-serif';
      ctx.fillText(item.label, x + barW / 2, padTop + chartH + 20);
    });
  }

  function formatRoleName(role) {
    if (role === 'admin') return 'Admin';
    if (role === 'owner') return 'Pet Owner';
    if (role === 'seller') return 'Seller';
    return 'Adopter/Buyer';
  }

  function getPetBadgeClass(status) {
    if (status === 'Approved') return 'badge-approved';
    if (status === 'Pending') return 'badge-pending';
    if (status === 'Rejected') return 'badge-rejected';
    return 'badge-info';
  }

  function initAdminDashboard() {
    var root = document.getElementById('adminDashboardRoot');
    if (!root) return;

    var adminUser = global.PetPalAuth.requireAuth(['admin']);
    if (!adminUser) return;

    var esc = global.PetPalStorage.escapeHtml;
    var activeTab = 'overview';
    var activeUserFilter = 'all';

    var sideBtns = document.querySelectorAll('[data-admin-tab]');
    var sections = document.querySelectorAll('[data-admin-section]');
    var userFilterBtns = document.querySelectorAll('[data-user-filter]');

    function switchTab(tab) {
      activeTab = tab;
      sideBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-admin-tab') === tab);
      });
      sections.forEach(function (sec) {
        var name = sec.getAttribute('data-admin-section');
        if (tab === 'overview' || name === tab) {
          sec.classList.remove('hidden');
        } else {
          sec.classList.add('hidden');
        }
      });
    }

    sideBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-admin-tab'));
      });
    });

    userFilterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        userFilterBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        activeUserFilter = btn.getAttribute('data-user-filter');
        renderAll();
      });
    });

    // Reject Pet Modal
    var rejectModal = document.getElementById('adminRejectPetModal');
    var rejectForm = document.getElementById('adminRejectPetForm');
    var closeRejectBtn = document.getElementById('closeRejectPetModal');

    // Confirm Modal
    var confirmModal = document.getElementById('adminConfirmModal');
    var confirmTitle = document.getElementById('confirmModalTitle');
    var confirmMessage = document.getElementById('confirmModalMessage');
    var closeConfirmBtn = document.getElementById('closeConfirmModal');
    var cancelConfirmBtn = document.getElementById('cancelConfirmBtn');
    var acceptConfirmBtn = document.getElementById('acceptConfirmBtn');
    var pendingConfirmAction = null;

    function openConfirmDialog(title, message, onConfirm) {
      confirmTitle.textContent = title;
      confirmMessage.textContent = message;
      pendingConfirmAction = onConfirm;
      confirmModal.classList.remove('hidden');
    }

    function closeConfirmDialog() {
      pendingConfirmAction = null;
      confirmModal.classList.add('hidden');
    }

    if (closeConfirmBtn) closeConfirmBtn.addEventListener('click', closeConfirmDialog);
    if (cancelConfirmBtn) cancelConfirmBtn.addEventListener('click', closeConfirmDialog);
    if (confirmModal) {
      confirmModal.addEventListener('click', function (e) {
        if (e.target === confirmModal) closeConfirmDialog();
      });
    }
    if (acceptConfirmBtn) {
      acceptConfirmBtn.addEventListener('click', function () {
        var fn = pendingConfirmAction;
        closeConfirmDialog();
        if (typeof fn === 'function') fn();
      });
    }

    // Pet Add/Edit Modal
    var petModal = document.getElementById('adminPetModal');
    var petForm = document.getElementById('adminPetForm');
    var petModalTitle = document.getElementById('adminPetModalTitle');
    var openAddPetBtn = document.getElementById('adminOpenAddPetBtn');
    var closePetModalBtn = document.getElementById('closeAdminPetModal');

    // Product Add/Edit Modal
    var prodModal = document.getElementById('adminProductModal');
    var prodForm = document.getElementById('adminProductForm');
    var prodModalTitle = document.getElementById('adminProductModalTitle');
    var openAddProdBtn = document.getElementById('adminOpenAddProdBtn');
    var closeProdModalBtn = document.getElementById('closeAdminProdModal');

    function renderAll() {
      var users = getData('users', []);
      var pets = getData('pets', []);
      var adoptions = getData('adoptions', []);
      var appointments = getData('appointments', []);
      var orders = getData('orders', []);
      var products = getData('products', []);
      var lostFound = getData('lostfound', []);

      var pendingPets = pets.filter(function (p) { return p.status === 'Pending'; });
      var approvedPets = pets.filter(function (p) { return p.status === 'Approved'; });
      var rejectedPets = pets.filter(function (p) { return p.status === 'Rejected'; });
      var ownersCount = users.filter(function (u) { return u.role === 'owner'; }).length;
      var sellersCount = users.filter(function (u) { return u.role === 'seller'; }).length;
      var pendingAdoptions = adoptions.filter(function (a) { return a.status === 'Pending'; });

      // Stat Cards
      document.getElementById('statAdminPendingPets').textContent = String(pendingPets.length);
      document.getElementById('statAdminApprovedPets').textContent = String(approvedPets.length);
      document.getElementById('statAdminRejectedPets').textContent = String(rejectedPets.length);
      document.getElementById('statAdminOwners').textContent = String(ownersCount);
      document.getElementById('statAdminSellers').textContent = String(sellersCount);
      document.getElementById('statAdminAdoptions').textContent = String(pendingAdoptions.length);

      document.getElementById('statAdminUsers').textContent = String(users.length);
      document.getElementById('statAdminPets').textContent = String(pets.length);
      document.getElementById('statAdminAppts').textContent = String(appointments.length);
      document.getElementById('statAdminOrders').textContent = String(orders.length);
      document.getElementById('statAdminLF').textContent = String(lostFound.length);

      // Red badge on Pet Approvals sidebar menu item
      var pendingBadge = document.getElementById('navPendingPetsBadge');
      if (pendingBadge) {
        pendingBadge.textContent = String(pendingPets.length);
        pendingBadge.classList.toggle('hidden', pendingPets.length === 0);
      }

      // Bar Chart
      var chartCanvas = document.getElementById('adminBarChart');
      drawAdminBarChart(chartCanvas, [
        { label: 'Pending Pets', value: pendingPets.length, color: '#f59e0b' },
        { label: 'Approved Pets', value: approvedPets.length, color: '#10b981' },
        { label: 'Rejected Pets', value: rejectedPets.length, color: '#ef4444' },
        { label: 'Owners', value: ownersCount, color: '#ff7a45' },
        { label: 'Sellers', value: sellersCount, color: '#2ec4b6' },
        { label: 'Pending Adopt', value: pendingAdoptions.length, color: '#5e60ce' }
      ]);

      // 1. Pet Listing Approvals Table
      var approvalsBody = document.getElementById('adminPetApprovalsBody');
      if (approvalsBody) {
        if (!pendingPets.length) {
          approvalsBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No pending pet listings awaiting approval. 🎉</td></tr>';
        } else {
          approvalsBody.innerHTML = pendingPets.map(function (p) {
            var ageText = p.ageLabel || (p.age + ' yrs');
            return (
              '<tr>' +
              '  <td><div class="table-item-flex"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" class="mini-thumb"><strong>' + esc(p.name) + '</strong></div></td>' +
              '  <td>' + esc(p.breed) + '<div class="text-xs text-muted">' + esc(p.type) + ' • ' + esc(ageText) + '</div></td>' +
              '  <td>' + global.PetPalStorage.formatPrice(p.price, true) + '</td>' +
              '  <td>' + esc(p.city) + '</td>' +
              '  <td>' + esc(p.ownerName || 'User') + '</td>' +
              '  <td>' + global.PetPalStorage.formatDate(p.createdAt) + '</td>' +
              '  <td class="table-actions">' +
              '    <button type="button" class="btn btn-sm btn-success js-accept-pet" data-id="' + esc(p.id) + '">Accept</button>' +
              '    <button type="button" class="btn btn-sm btn-danger-outline js-reject-pet" data-id="' + esc(p.id) + '">Reject</button>' +
              '  </td>' +
              '</tr>'
            );
          }).join('');
        }
      }

      // 2. Adoption Requests Table
      var adoptBody = document.getElementById('adminAdoptionsBody');
      if (adoptBody) {
        if (!adoptions.length) {
          adoptBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No adoption requests submitted yet.</td></tr>';
        } else {
          adoptBody.innerHTML = adoptions.map(function (req) {
            var badge = req.status === 'Approved' ? 'badge-approved' : (req.status === 'Rejected' ? 'badge-rejected' : 'badge-pending');
            return (
              '<tr>' +
              '  <td><strong>' + esc(req.petName) + '</strong></td>' +
              '  <td>' + esc(req.applicantName) + '<div class="text-xs text-muted">' + esc(req.applicantEmail) + '</div></td>' +
              '  <td>' + esc(req.city) + ' • ' + esc(req.housing) + '</td>' +
              '  <td>' + global.PetPalStorage.formatDate(req.createdAt) + '</td>' +
              '  <td><span class="badge ' + badge + '">' + esc(req.status) + '</span></td>' +
              '  <td class="table-actions">' +
              (req.status === 'Pending'
                ? '<button type="button" class="btn btn-sm btn-success js-approve-adopt" data-id="' + esc(req.id) + '">Accept</button>' +
                  '<button type="button" class="btn btn-sm btn-danger-outline js-reject-adopt" data-id="' + esc(req.id) + '">Reject</button>'
                : '<span class="text-xs text-muted">Reviewed</span>') +
              '  </td>' +
              '</tr>'
            );
          }).join('');
        }
      }

      // 3. All Pets Management Table
      var petsBody = document.getElementById('adminPetsBody');
      if (petsBody) {
        petsBody.innerHTML = pets.map(function (p) {
          var badge = getPetBadgeClass(p.status);
          return (
            '<tr>' +
            '  <td><div class="table-item-flex"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" class="mini-thumb"><div><strong>' + esc(p.name) + '</strong><div class="text-xs text-muted">by ' + esc(p.ownerName || 'Owner') + '</div></div></div></td>' +
            '  <td>' + esc(p.type) + ' • ' + esc(p.breed) + '</td>' +
            '  <td>' + esc(p.city) + '</td>' +
            '  <td>' + global.PetPalStorage.formatPrice(p.price, true) + '</td>' +
            '  <td><span class="badge ' + badge + '">' + esc(p.status) + '</span></td>' +
            '  <td class="table-actions">' +
            '    <button type="button" class="btn btn-sm btn-outline js-edit-pet" data-id="' + esc(p.id) + '">Edit</button>' +
            '    <button type="button" class="btn btn-sm btn-danger-outline js-delete-pet" data-id="' + esc(p.id) + '">Remove</button>' +
            '  </td>' +
            '</tr>'
          );
        }).join('');
      }

      // 4. Users Management Table (with role tabs, pet counts, status, block/unblock, delete)
      var usersBody = document.getElementById('adminUsersBody');
      if (usersBody) {
        var filteredUsers = users.filter(function (u) {
          return activeUserFilter === 'all' ? true : u.role === activeUserFilter;
        });

        if (!filteredUsers.length) {
          usersBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No users found in this category.</td></tr>';
        } else {
          usersBody.innerHTML = filteredUsers.map(function (u) {
            var isSelf = u.id === adminUser.id;
            var isBlocked = Boolean(u.blocked || u.status === 'Blocked');
            var statusLabel = isBlocked ? 'Blocked' : 'Active';
            var statusCls = isBlocked ? 'badge-rejected' : 'badge-approved';
            var petsCount = pets.filter(function (p) { return p.ownerId === u.id; }).length;

            return (
              '<tr>' +
              '  <td><strong>' + esc(u.name) + '</strong>' + (isSelf ? ' <span class="badge badge-info">You</span>' : '') + '</td>' +
              '  <td>' + esc(u.email) + '</td>' +
              '  <td><span class="badge badge-type">' + esc(formatRoleName(u.role)) + '</span></td>' +
              '  <td>' + global.PetPalStorage.formatDate(u.createdAt) + '</td>' +
              '  <td><strong>' + petsCount + '</strong></td>' +
              '  <td><span class="badge ' + statusCls + '">' + statusLabel + '</span></td>' +
              '  <td class="table-actions">' +
              (!isSelf
                ? '<button type="button" class="btn btn-sm btn-outline js-toggle-block-user" data-id="' + esc(u.id) + '">' + (isBlocked ? 'Unblock' : 'Block') + '</button>' +
                  '<button type="button" class="btn btn-sm btn-danger-outline js-delete-user" data-id="' + esc(u.id) + '">Delete</button>'
                : '<span class="text-xs text-muted">Protected Admin</span>') +
              '  </td>' +
              '</tr>'
            );
          }).join('');
        }
      }

      // 5. Products Management Table
      var prodsBody = document.getElementById('adminProductsBody');
      if (prodsBody) {
        prodsBody.innerHTML = products.map(function (pr) {
          return (
            '<tr>' +
            '  <td><div class="table-item-flex"><img src="' + esc(pr.image) + '" alt="' + esc(pr.name) + '" class="mini-thumb"><strong>' + esc(pr.name) + '</strong></div></td>' +
            '  <td>' + esc(pr.category) + '</td>' +
            '  <td>$' + Number(pr.price).toFixed(2) + '</td>' +
            '  <td>' + esc(pr.stock || 0) + '</td>' +
            '  <td class="table-actions">' +
            '    <button type="button" class="btn btn-sm btn-outline js-edit-prod" data-id="' + esc(pr.id) + '">Edit</button>' +
            '    <button type="button" class="btn btn-sm btn-danger-outline js-delete-prod" data-id="' + esc(pr.id) + '">Delete</button>' +
            '  </td>' +
            '</tr>'
          );
        }).join('');
      }

      // 6. Orders Management Table
      var ordersBody = document.getElementById('adminOrdersBody');
      if (ordersBody) {
        if (!orders.length) {
          ordersBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No shop orders placed yet.</td></tr>';
        } else {
          ordersBody.innerHTML = orders.map(function (o) {
            var statuses = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];
            var opts = statuses.map(function (st) {
              return '<option value="' + st + '"' + (o.status === st ? ' selected' : '') + '>' + st + '</option>';
            }).join('');
            var cls = global.PetPalShop ? global.PetPalShop.getOrderBadgeClass(o.status) : 'badge-pending';
            return (
              '<tr>' +
              '  <td><strong>#' + esc(o.id) + '</strong></td>' +
              '  <td>' + esc(o.userName) + '<div class="text-xs text-muted">' + esc(o.city) + '</div></td>' +
              '  <td>' + (o.items || []).length + ' item(s)</td>' +
              '  <td>$' + Number(o.total).toFixed(2) + '</td>' +
              '  <td><span class="badge ' + cls + '">' + esc(o.status) + '</span></td>' +
              '  <td><select class="inline-select js-order-status" data-id="' + esc(o.id) + '">' + opts + '</select></td>' +
              '</tr>'
            );
          }).join('');
        }
      }
    }

    // Reject Pet Modal handlers
    if (closeRejectBtn && rejectModal) {
      closeRejectBtn.addEventListener('click', function () { rejectModal.classList.add('hidden'); });
    }
    if (rejectModal) {
      rejectModal.addEventListener('click', function (e) {
        if (e.target === rejectModal) rejectModal.classList.add('hidden');
      });
    }
    if (rejectForm) {
      rejectForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var pid = document.getElementById('rejectPetId').value;
        var reason = document.getElementById('rejectPetReason').value.trim();
        if (!reason) {
          global.PetPalLayout.showToast('Please provide a rejection reason.', 'error');
          return;
        }
        var pet = updateItem('pets', pid, {
          status: 'Rejected',
          rejectionReason: reason
        });
        if (pet && global.PetPalNotifications && pet.ownerId) {
          global.PetPalNotifications.createNotification({
            userId: pet.ownerId,
            title: 'Pet Listing Rejected',
            message: 'Your pet ' + pet.name + ' was rejected: ' + reason,
            type: 'warning',
            link: 'owner-dashboard.html'
          });
        }
        rejectForm.reset();
        rejectModal.classList.add('hidden');
        global.PetPalLayout.showToast('Pet listing rejected and poster notified.', 'info');
        renderAll();
      });
    }

    // Table actions via event delegation
    root.addEventListener('click', function (e) {
      // Accept pending pet listing
      var acceptPetBtn = e.target.closest('.js-accept-pet');
      if (acceptPetBtn) {
        var petId = acceptPetBtn.getAttribute('data-id');
        var acceptedPet = updateItem('pets', petId, {
          status: 'Approved',
          rejectionReason: ''
        });
        if (acceptedPet) {
          if (global.PetPalNotifications && acceptedPet.ownerId) {
            global.PetPalNotifications.createNotification({
              userId: acceptedPet.ownerId,
              title: 'Pet Listing Approved',
              message: 'Your pet ' + acceptedPet.name + ' has been approved.',
              type: 'success',
              link: 'pet-detail.html?id=' + encodeURIComponent(acceptedPet.id)
            });
          }
          global.PetPalLayout.showToast(acceptedPet.name + ' approved and published!', 'success');
          renderAll();
        }
        return;
      }

      // Open reject pet reason modal
      var rejectPetBtn = e.target.closest('.js-reject-pet');
      if (rejectPetBtn && rejectModal) {
        var rpid = rejectPetBtn.getAttribute('data-id');
        var rpet = getData('pets', []).find(function (p) { return p.id === rpid; });
        if (!rpet) return;
        document.getElementById('rejectPetId').value = rpet.id;
        document.getElementById('rejectPetModalTitle').textContent = 'Reject Listing: ' + rpet.name;
        document.getElementById('rejectPetReason').value = '';
        rejectModal.classList.remove('hidden');
        return;
      }

      // Accept adoption request -> marks pet Adopted & rejects other pending requests for same pet
      var approveBtn = e.target.closest('.js-approve-adopt');
      if (approveBtn) {
        var reqId = approveBtn.getAttribute('data-id');
        var req = updateItem('adoptions', reqId, { status: 'Approved' });
        if (req) {
          updateItem('pets', req.petId, { status: 'Adopted' });

          // Reject all other pending adoption requests for this same pet
          var allAdoptions = getData('adoptions', []);
          var rejectedOthers = [];
          var updatedAdoptions = allAdoptions.map(function (item) {
            if (item.petId === req.petId && item.id !== req.id && item.status === 'Pending') {
              rejectedOthers.push(item);
              return Object.assign({}, item, { status: 'Rejected', updatedAt: new Date().toISOString() });
            }
            return item;
          });
          setData('adoptions', updatedAdoptions);

          if (global.PetPalNotifications) {
            global.PetPalNotifications.createNotification({
              userId: req.applicantId,
              title: 'Adoption Approved! 🎉',
              message: 'Congratulations! Your adoption request for ' + req.petName + ' was approved.',
              type: 'success',
              link: 'adopt.html'
            });
            rejectedOthers.forEach(function (other) {
              global.PetPalNotifications.createNotification({
                userId: other.applicantId,
                title: 'Adoption Request Update',
                message: 'Your adoption request for ' + other.petName + ' was rejected because another applicant was approved.',
                type: 'warning',
                link: 'adopt.html'
              });
            });
            if (req.ownerId && req.ownerId !== req.applicantId) {
              global.PetPalNotifications.createNotification({
                userId: req.ownerId,
                title: req.petName + ' Marked Adopted',
                message: 'Admin accepted ' + req.applicantName + '’s adoption application for ' + req.petName + '.',
                type: 'success',
                link: 'owner-dashboard.html'
              });
            }
          }
          global.PetPalLayout.showToast('Adoption accepted & ' + req.petName + ' marked as Adopted!', 'success');
          renderAll();
        }
        return;
      }

      // Reject adoption request
      var rejectBtn = e.target.closest('.js-reject-adopt');
      if (rejectBtn) {
        var rejId = rejectBtn.getAttribute('data-id');
        var rejReq = updateItem('adoptions', rejId, { status: 'Rejected' });
        if (rejReq && global.PetPalNotifications) {
          global.PetPalNotifications.createNotification({
            userId: rejReq.applicantId,
            title: 'Adoption Request Update',
            message: 'Your adoption request for ' + rejReq.petName + ' was rejected.',
            type: 'warning',
            link: 'adopt.html'
          });
        }
        global.PetPalLayout.showToast('Adoption request rejected.', 'info');
        renderAll();
        return;
      }

      // Delete/Remove pet (with confirm dialog, notifies poster)
      var delPetBtn = e.target.closest('.js-delete-pet');
      if (delPetBtn) {
        var delPetId = delPetBtn.getAttribute('data-id');
        var targetPet = getData('pets', []).find(function (p) { return p.id === delPetId; });
        if (!targetPet) return;
        openConfirmDialog(
          'Remove Pet Listing',
          'Are you sure you want to remove "' + targetPet.name + '" from PetPal?',
          function () {
            deleteItem('pets', targetPet.id);
            // Clean up pending adoption requests for this removed pet
            var nextAdoptions = getData('adoptions', []).filter(function (a) {
              return !(a.petId === targetPet.id && a.status === 'Pending');
            });
            setData('adoptions', nextAdoptions);

            if (global.PetPalNotifications && targetPet.ownerId && targetPet.ownerId !== adminUser.id) {
              global.PetPalNotifications.createNotification({
                userId: targetPet.ownerId,
                title: 'Pet Listing Removed',
                message: 'Your pet ' + targetPet.name + ' was removed by the admin.',
                type: 'warning',
                link: 'owner-dashboard.html'
              });
            }
            global.PetPalLayout.showToast('Pet listing removed.', 'info');
            renderAll();
          }
        );
        return;
      }

      // Edit Pet
      var editPetBtn = e.target.closest('.js-edit-pet');
      if (editPetBtn) {
        var pet = getData('pets', []).find(function (p) { return p.id === editPetBtn.getAttribute('data-id'); });
        if (!pet || !petModal) return;
        petModalTitle.textContent = 'Edit Pet: ' + pet.name;
        document.getElementById('adminPetId').value = pet.id;
        document.getElementById('adminPetName').value = pet.name;
        document.getElementById('adminPetType').value = pet.type;
        document.getElementById('adminPetBreed').value = pet.breed;
        document.getElementById('adminPetAge').value = pet.age;
        document.getElementById('adminPetPrice').value = pet.price;
        document.getElementById('adminPetCity').value = pet.city;
        document.getElementById('adminPetStatus').value = pet.status;
        document.getElementById('adminPetImage').value = pet.image || '';
        document.getElementById('adminPetDesc').value = pet.description || '';
        petModal.classList.remove('hidden');
        return;
      }

      // Block / Unblock User
      var blockBtn = e.target.closest('.js-toggle-block-user');
      if (blockBtn) {
        var buid = blockBtn.getAttribute('data-id');
        if (buid === adminUser.id) return;
        var targetUser = getData('users', []).find(function (u) { return u.id === buid; });
        if (!targetUser) return;
        var nextBlocked = !(targetUser.blocked || targetUser.status === 'Blocked');
        updateItem('users', buid, {
          blocked: nextBlocked,
          status: nextBlocked ? 'Blocked' : 'Active'
        });
        global.PetPalLayout.showToast(
          targetUser.name + (nextBlocked ? ' has been blocked.' : ' has been unblocked.'),
          nextBlocked ? 'warning' : 'success'
        );
        renderAll();
        return;
      }

      // Delete User (with confirm dialog + cascading removal of pets, pending adoptions, notifications)
      var delUserBtn = e.target.closest('.js-delete-user');
      if (delUserBtn) {
        var duid = delUserBtn.getAttribute('data-id');
        if (duid === adminUser.id) return;
        var userToDel = getData('users', []).find(function (u) { return u.id === duid; });
        if (!userToDel) return;
        var isPoster = userToDel.role === 'owner' || userToDel.role === 'seller';
        var msg = isPoster
          ? 'Delete "' + userToDel.name + '"? This will also remove all their pet listings, pending adoption requests for those pets, and their notifications.'
          : 'Delete "' + userToDel.name + '" and their notifications?';

        openConfirmDialog('Delete ' + formatRoleName(userToDel.role), msg, function () {
          deleteItem('users', duid);

          // Remove all pets belonging to this user
          var allPets = getData('pets', []);
          var removedPetIds = {};
          var remainingPets = allPets.filter(function (p) {
            if (p.ownerId === duid) {
              removedPetIds[p.id] = true;
              return false;
            }
            return true;
          });
          setData('pets', remainingPets);

          // Remove pending adoption requests for those pets (or by this user)
          var nextAdoptions = getData('adoptions', []).filter(function (a) {
            if (a.status === 'Pending' && (removedPetIds[a.petId] || a.applicantId === duid)) {
              return false;
            }
            return true;
          });
          setData('adoptions', nextAdoptions);

          // Remove notifications for this user
          var nextNotifs = getData('notifications', []).filter(function (n) {
            return n.userId !== duid;
          });
          setData('notifications', nextNotifs);

          global.PetPalLayout.showToast(userToDel.name + ' and all associated listings were deleted.', 'info');
          renderAll();
        });
        return;
      }

      // Product Delete / Edit
      var delProdBtn = e.target.closest('.js-delete-prod');
      if (delProdBtn) {
        deleteItem('products', delProdBtn.getAttribute('data-id'));
        global.PetPalLayout.showToast('Product deleted.', 'info');
        renderAll();
        return;
      }

      var editProdBtn = e.target.closest('.js-edit-prod');
      if (editProdBtn) {
        var prod = getData('products', []).find(function (p) { return p.id === editProdBtn.getAttribute('data-id'); });
        if (!prod || !prodModal) return;
        prodModalTitle.textContent = 'Edit Product';
        document.getElementById('adminProdId').value = prod.id;
        document.getElementById('adminProdName').value = prod.name;
        document.getElementById('adminProdCategory').value = prod.category;
        document.getElementById('adminProdPrice').value = prod.price;
        document.getElementById('adminProdStock').value = prod.stock || 20;
        document.getElementById('adminProdImage').value = prod.image || '';
        document.getElementById('adminProdDesc').value = prod.description || '';
        prodModal.classList.remove('hidden');
      }
    });

    root.addEventListener('change', function (e) {
      var ordSel = e.target.closest('.js-order-status');
      if (ordSel) {
        var oid = ordSel.getAttribute('data-id');
        var newStatus = ordSel.value;
        var updatedOrder = updateItem('orders', oid, { status: newStatus });
        if (updatedOrder && global.PetPalNotifications) {
          global.PetPalNotifications.createNotification({
            userId: updatedOrder.userId,
            title: 'Order Status Updated',
            message: 'Your order #' + updatedOrder.id + ' is now "' + newStatus + '".',
            type: newStatus === 'Delivered' ? 'success' : (newStatus === 'Cancelled' ? 'warning' : 'info'),
            link: 'orders.html'
          });
        }
        global.PetPalLayout.showToast('Order status updated to ' + newStatus + '.', 'success');
        renderAll();
      }
    });

    // Add Pet button & modal
    if (openAddPetBtn && petModal) {
      openAddPetBtn.addEventListener('click', function () {
        petForm.reset();
        document.getElementById('adminPetId').value = '';
        petModalTitle.textContent = 'Add New Pet';
        petModal.classList.remove('hidden');
      });
    }
    if (closePetModalBtn && petModal) {
      closePetModalBtn.addEventListener('click', function () { petModal.classList.add('hidden'); });
    }
    if (petForm) {
      petForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var id = document.getElementById('adminPetId').value;
        var ageNum = parseFloat(document.getElementById('adminPetAge').value) || 1;
        var priceNum = parseFloat(document.getElementById('adminPetPrice').value) || 0;
        var payload = {
          name: document.getElementById('adminPetName').value.trim(),
          type: document.getElementById('adminPetType').value,
          breed: document.getElementById('adminPetBreed').value.trim(),
          age: ageNum,
          ageLabel: ageNum + (ageNum === 1 ? ' year' : ' years'),
          price: priceNum,
          listingType: priceNum === 0 ? 'Adoption' : 'Sale',
          city: document.getElementById('adminPetCity').value.trim(),
          status: document.getElementById('adminPetStatus').value,
          image: document.getElementById('adminPetImage').value.trim() || 'https://placehold.co/600x400/fff0e8/ff7a45?text=PetPal',
          description: document.getElementById('adminPetDesc').value.trim(),
          characteristics: ['Friendly', 'Verified'],
          vaccinated: true
        };

        if (id) {
          updateItem('pets', id, payload);
          global.PetPalLayout.showToast('Pet updated!', 'success');
        } else {
          payload.id = generateId('pet');
          payload.ownerId = adminUser.id;
          payload.ownerName = adminUser.name;
          addItem('pets', payload);
          global.PetPalLayout.showToast('New pet added!', 'success');
        }
        petModal.classList.add('hidden');
        renderAll();
      });
    }

    // Add Product button & modal
    if (openAddProdBtn && prodModal) {
      openAddProdBtn.addEventListener('click', function () {
        prodForm.reset();
        document.getElementById('adminProdId').value = '';
        prodModalTitle.textContent = 'Add New Product';
        prodModal.classList.remove('hidden');
      });
    }
    if (closeProdModalBtn && prodModal) {
      closeProdModalBtn.addEventListener('click', function () { prodModal.classList.add('hidden'); });
    }
    if (prodForm) {
      prodForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var id = document.getElementById('adminProdId').value;
        var payload = {
          name: document.getElementById('adminProdName').value.trim(),
          category: document.getElementById('adminProdCategory').value,
          price: parseFloat(document.getElementById('adminProdPrice').value) || 0,
          stock: parseInt(document.getElementById('adminProdStock').value, 10) || 10,
          rating: 4.8,
          image: document.getElementById('adminProdImage').value.trim() || 'https://placehold.co/600x400/fff0e8/ff7a45?text=PetPal+Shop',
          description: document.getElementById('adminProdDesc').value.trim()
        };

        if (id) {
          updateItem('products', id, payload);
          global.PetPalLayout.showToast('Product updated!', 'success');
        } else {
          payload.id = generateId('prod');
          addItem('products', payload);
          global.PetPalLayout.showToast('Product added to shop!', 'success');
        }
        prodModal.classList.add('hidden');
        renderAll();
      });
    }

    window.addEventListener('resize', function () {
      renderAll();
    });

    switchTab(activeTab);
    renderAll();
  }

  document.addEventListener('DOMContentLoaded', initAdminDashboard);
})(window);
