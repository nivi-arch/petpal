/**
 * PetPal - Pet Shop, Shopping Cart, Checkout & Order History
 */

(function (global) {
  'use strict';

  function addToCart(productId) {
    var products = getData('products', []);
    var product = products.find(function (p) { return p.id === productId; });
    if (!product) return;

    var cart = getData('cart', []);
    var existing = cart.find(function (c) { return c.productId === productId; });
    if (existing) {
      existing.quantity = (Number(existing.quantity) || 1) + 1;
    } else {
      cart.push({
        productId: product.id,
        name: product.name,
        price: Number(product.price),
        category: product.category,
        image: product.image,
        quantity: 1
      });
    }
    setData('cart', cart);

    if (global.PetPalLayout) {
      global.PetPalLayout.refreshCartBadge();
      global.PetPalLayout.showToast('Added "' + product.name + '" to cart!', 'success');
    }
  }

  function initProductsPage() {
    var grid = document.getElementById('productsGrid');
    if (!grid) return;

    var searchInput = document.getElementById('productSearchInput');
    var catBtns = document.querySelectorAll('[data-cat-filter]');
    var activeCategory = 'all';

    function renderProducts() {
      var products = getData('products', []);
      var q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      var esc = global.PetPalStorage.escapeHtml;

      var filtered = products.filter(function (p) {
        if (activeCategory !== 'all' && p.category !== activeCategory) return false;
        if (q) {
          var hay = (p.name + ' ' + p.category + ' ' + p.description).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (!filtered.length) {
        grid.innerHTML =
          '<div class="empty-state card grid-full">' +
          '  <div class="empty-icon">🛍️</div>' +
          '  <h3>No products found</h3>' +
          '  <p>Try a different category or search keyword.</p>' +
          '</div>';
        return;
      }

      grid.innerHTML = filtered.map(function (p) {
        return (
          '<article class="card product-card">' +
          '  <div class="card-img-wrap">' +
          '    <img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" class="card-img" loading="lazy">' +
          '    <span class="badge badge-type card-badge-top">' + esc(p.category) + '</span>' +
          '  </div>' +
          '  <div class="card-body">' +
          '    <div class="pet-card-header">' +
          '      <h3>' + esc(p.name) + '</h3>' +
          '    </div>' +
          '    <p class="text-sm text-muted product-desc">' + esc(p.description) + '</p>' +
          '    <div class="product-bottom">' +
          '      <div>' +
          '        <span class="price-tag">' + global.PetPalStorage.formatPrice(p.price) + '</span>' +
          '        <span class="text-xs text-muted"> • ⭐ ' + esc(p.rating || '4.8') + '</span>' +
          '      </div>' +
          '      <button type="button" class="btn btn-primary btn-sm js-add-cart" data-id="' + esc(p.id) + '">Add to Cart</button>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      }).join('');
    }

    catBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        catBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        activeCategory = btn.getAttribute('data-cat-filter');
        renderProducts();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', renderProducts);
    }

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-add-cart');
      if (!btn) return;
      addToCart(btn.getAttribute('data-id'));
    });

    renderProducts();
  }

  function initCartPage() {
    var cartList = document.getElementById('cartItemsList');
    if (!cartList) return;

    var user = global.PetPalAuth.getCurrentUser();
    var subtotalEl = document.getElementById('cartSubtotal');
    var shippingEl = document.getElementById('cartShipping');
    var totalEl = document.getElementById('cartTotal');
    var checkoutForm = document.getElementById('checkoutForm');
    var paymentSelect = document.getElementById('checkoutPayment');
    var cardFields = document.getElementById('cardDetailsFields');

    if (user) {
      var nameEl = document.getElementById('checkoutName');
      var cityEl = document.getElementById('checkoutCity');
      var phoneEl = document.getElementById('checkoutPhone');
      if (nameEl && !nameEl.value) nameEl.value = user.name || '';
      if (cityEl && !cityEl.value) cityEl.value = user.city || '';
      if (phoneEl && !phoneEl.value) phoneEl.value = user.phone || '';
    }

    function calculateTotals(cart) {
      var subtotal = cart.reduce(function (sum, item) {
        return sum + (Number(item.price) * (Number(item.quantity) || 1));
      }, 0);
      var shipping = subtotal === 0 || subtotal >= 50 ? 0 : 5.99;
      return {
        subtotal: subtotal,
        shipping: shipping,
        total: subtotal + shipping
      };
    }

    function renderCart() {
      var cart = getData('cart', []);
      var esc = global.PetPalStorage.escapeHtml;
      var totals = calculateTotals(cart);

      if (subtotalEl) subtotalEl.textContent = '$' + totals.subtotal.toFixed(2);
      if (shippingEl) shippingEl.textContent = totals.shipping === 0 ? 'Free' : '$' + totals.shipping.toFixed(2);
      if (totalEl) totalEl.textContent = '$' + totals.total.toFixed(2);

      if (!cart.length) {
        cartList.innerHTML =
          '<div class="empty-state card">' +
          '  <div class="empty-icon">🛒</div>' +
          '  <h3>Your cart is empty</h3>' +
          '  <p>Browse food, toys, grooming essentials, and accessories for your pet.</p>' +
          '  <a href="products.html" class="btn btn-primary">Shop Pet Products</a>' +
          '</div>';
        return;
      }

      cartList.innerHTML = cart.map(function (item) {
        var lineTotal = Number(item.price) * (Number(item.quantity) || 1);
        return (
          '<div class="card cart-item">' +
          '  <img src="' + esc(item.image) + '" alt="' + esc(item.name) + '" class="thumb-img">' +
          '  <div class="cart-item-info">' +
          '    <h4>' + esc(item.name) + '</h4>' +
          '    <p class="text-sm text-muted">' + esc(item.category) + ' • $' + Number(item.price).toFixed(2) + ' each</p>' +
          '  </div>' +
          '  <div class="qty-controls">' +
          '    <button type="button" class="btn btn-sm btn-outline js-qty-dec" data-id="' + esc(item.productId) + '">−</button>' +
          '    <span class="qty-val">' + esc(item.quantity) + '</span>' +
          '    <button type="button" class="btn btn-sm btn-outline js-qty-inc" data-id="' + esc(item.productId) + '">+</button>' +
          '  </div>' +
          '  <div class="cart-line-total">$' + lineTotal.toFixed(2) + '</div>' +
          '  <button type="button" class="btn btn-sm btn-danger-outline js-remove-cart" data-id="' + esc(item.productId) + '">Remove</button>' +
          '</div>'
        );
      }).join('');
    }

    cartList.addEventListener('click', function (e) {
      var cart = getData('cart', []);
      var dec = e.target.closest('.js-qty-dec');
      var inc = e.target.closest('.js-qty-inc');
      var rem = e.target.closest('.js-remove-cart');

      if (dec) {
        var pidDec = dec.getAttribute('data-id');
        cart = cart.map(function (item) {
          if (item.productId === pidDec) {
            item.quantity = Math.max(1, (Number(item.quantity) || 1) - 1);
          }
          return item;
        });
        setData('cart', cart);
        global.PetPalLayout.refreshCartBadge();
        renderCart();
      } else if (inc) {
        var pidInc = inc.getAttribute('data-id');
        cart = cart.map(function (item) {
          if (item.productId === pidInc) {
            item.quantity = (Number(item.quantity) || 1) + 1;
          }
          return item;
        });
        setData('cart', cart);
        global.PetPalLayout.refreshCartBadge();
        renderCart();
      } else if (rem) {
        var pidRem = rem.getAttribute('data-id');
        cart = cart.filter(function (item) { return item.productId !== pidRem; });
        setData('cart', cart);
        global.PetPalLayout.refreshCartBadge();
        global.PetPalLayout.showToast('Item removed from cart.', 'info');
        renderCart();
      }
    });

    if (paymentSelect && cardFields) {
      paymentSelect.addEventListener('change', function () {
        if (paymentSelect.value === 'Card') {
          cardFields.classList.remove('hidden');
        } else {
          cardFields.classList.add('hidden');
        }
      });
    }

    if (checkoutForm) {
      checkoutForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var cart = getData('cart', []);
        if (!cart.length) {
          global.PetPalLayout.showToast('Your cart is empty! Add items before checking out.', 'error');
          return;
        }

        var currentUser = global.PetPalAuth.getCurrentUser();
        if (!currentUser) {
          sessionStorage.setItem('petpal_redirect_after_login', window.location.href);
          global.PetPalLayout.showToast('Please login to complete your order.', 'warning');
          setTimeout(function () {
            window.location.href = 'login.html?reason=auth';
          }, 500);
          return;
        }

        var fullName = document.getElementById('checkoutName').value.trim();
        var address = document.getElementById('checkoutAddress').value.trim();
        var city = document.getElementById('checkoutCity').value.trim();
        var phone = document.getElementById('checkoutPhone').value.trim();
        var paymentMethod = paymentSelect ? paymentSelect.value : 'Card';

        if (!fullName || !address || !city || !phone) {
          global.PetPalLayout.showToast('Please complete all shipping fields.', 'error');
          return;
        }

        if (paymentMethod === 'Card') {
          var cardNum = (document.getElementById('checkoutCardNum').value || '').replace(/\s+/g, '');
          if (cardNum.length < 12) {
            global.PetPalLayout.showToast('Please enter a valid simulated 12-16 digit card number.', 'error');
            return;
          }
        }

        var totals = calculateTotals(cart);
        var order = addItem('orders', {
          id: generateId('ord'),
          userId: currentUser.id,
          userName: fullName,
          userEmail: currentUser.email,
          items: cart,
          subtotal: totals.subtotal,
          shipping: totals.shipping,
          total: totals.total,
          address: address,
          city: city,
          phone: phone,
          paymentMethod: paymentMethod,
          status: 'Processing'
        });

        setData('cart', []);
        global.PetPalLayout.refreshCartBadge();

        if (global.PetPalNotifications) {
          global.PetPalNotifications.createNotification({
            userId: currentUser.id,
            title: 'Order Placed (' + order.id + ')',
            message: 'Your order of $' + totals.total.toFixed(2) + ' is now Processing.',
            type: 'success',
            link: 'orders.html'
          });
          var admins = getData('users', []).filter(function (u) { return u.role === 'admin'; });
          admins.forEach(function (adm) {
            global.PetPalNotifications.createNotification({
              userId: adm.id,
              title: 'New Shop Order',
              message: fullName + ' placed an order totaling $' + totals.total.toFixed(2) + '.',
              type: 'info',
              link: 'admin-dashboard.html'
            });
          });
        }

        global.PetPalLayout.showToast('Order placed successfully!', 'success');
        setTimeout(function () {
          window.location.href = 'orders.html';
        }, 600);
      });
    }

    renderCart();
  }

  function getOrderBadgeClass(status) {
    if (status === 'Delivered') return 'badge-approved';
    if (status === 'Shipped') return 'badge-info';
    if (status === 'Cancelled') return 'badge-rejected';
    return 'badge-pending';
  }

  function initOrdersPage() {
    var listEl = document.getElementById('ordersList');
    if (!listEl) return;

    var user = global.PetPalAuth.requireAuth();
    if (!user) return;

    var orders = getData('orders', []).filter(function (o) {
      return user.role === 'admin' ? true : o.userId === user.id;
    });
    var esc = global.PetPalStorage.escapeHtml;

    if (!orders.length) {
      listEl.innerHTML =
        '<div class="empty-state card">' +
        '  <div class="empty-icon">📦</div>' +
        '  <h3>No orders yet</h3>' +
        '  <p>Once you checkout from the Pet Shop, your order history and tracking status will appear here.</p>' +
        '  <a href="products.html" class="btn btn-primary">Explore Pet Shop</a>' +
        '</div>';
      return;
    }

    listEl.innerHTML = orders.map(function (ord) {
      var itemsHtml = (ord.items || []).map(function (it) {
        return (
          '<div class="order-line-item">' +
          '  <span>' + esc(it.name) + ' × ' + esc(it.quantity) + '</span>' +
          '  <span>$' + (Number(it.price) * Number(it.quantity)).toFixed(2) + '</span>' +
          '</div>'
        );
      }).join('');

      return (
        '<div class="card order-card">' +
        '  <div class="order-header">' +
        '    <div>' +
        '      <h4>Order #' + esc(ord.id) + '</h4>' +
        '      <p class="text-sm text-muted">Placed on ' + global.PetPalStorage.formatDate(ord.createdAt) + ' • Payment: ' + esc(ord.paymentMethod) + '</p>' +
        '    </div>' +
        '    <span class="badge ' + getOrderBadgeClass(ord.status) + '">' + esc(ord.status) + '</span>' +
        '  </div>' +
        '  <div class="order-items-box">' + itemsHtml + '</div>' +
        '  <div class="order-footer">' +
        '    <span class="text-sm text-muted">Ship to: ' + esc(ord.address) + ', ' + esc(ord.city) + ' (' + esc(ord.phone) + ')</span>' +
        '    <strong class="order-total">Total: $' + Number(ord.total).toFixed(2) + '</strong>' +
        '  </div>' +
        '</div>'
      );
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initProductsPage();
    initCartPage();
    initOrdersPage();
  });

  global.PetPalShop = {
    addToCart: addToCart,
    getOrderBadgeClass: getOrderBadgeClass
  };
})(window);
