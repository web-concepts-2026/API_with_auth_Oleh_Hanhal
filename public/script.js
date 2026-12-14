const API_URL = '/api/products'
const LIMIT = 10
const TOKEN_KEY = 'token'

const loginView = document.getElementById('login-view')
const appView = document.getElementById('app-view')
const loginForm = document.getElementById('login-form')
const loginError = document.getElementById('login-error')
const userBox = document.getElementById('user-box')
const userName = document.getElementById('user-name')
const logoutBtn = document.getElementById('logout-btn')

function decodeToken(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

function showLogin() {
  appView.hidden = true
  userBox.hidden = true
  loginView.hidden = false
}

function showApp(payload) {
  userName.textContent = payload.login
  loginView.hidden = true
  appView.hidden = false
  userBox.hidden = false
  loadProducts(1)
}

function logout() {
  localStorage.removeItem(TOKEN_KEY)
  clearProducts()
  showLogin()
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  loginError.hidden = true

  try {
    const response = await fetch('/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        login: document.getElementById('login').value,
        password: document.getElementById('password').value,
      }),
    })

    if (!response.ok) {
      loginError.textContent = 'Wrong login or password'
      loginError.hidden = false
      return
    }

    const { token } = await response.json()
    localStorage.setItem(TOKEN_KEY, token)
    loginForm.reset()
    showApp(decodeToken(token))
  } catch {
    loginError.textContent = 'Cannot reach the server'
    loginError.hidden = false
  }
})

logoutBtn.addEventListener('click', logout)

let currentPage = 1;
let totalPages = 1;
const pageInfo = document.querySelector('.page-info');

const productsSection = document.getElementById('products')
const paginationNav = document.getElementById('pagination')
const prevBtn = paginationNav.querySelector('button:first-child');
const nextBtn = paginationNav.querySelector('button:last-child');

function clearProducts() {
  while (productsSection.firstChild) {
      productsSection.removeChild(productsSection.firstChild);
  }
}

function calculateDiscountPercentage(price, salePrice) {
  if (!salePrice || salePrice >= price) return null;
  const discount = Math.round(((price - salePrice) / price) * 100);
  if (discount > 0) {
    return discount
  }
  return null
}

function createProductElement (product) {
  const isOutOfStock = product.stock_quantity <= 0
  const discountPercent = calculateDiscountPercentage(product.price, product.sale_price);

  const article = document.createElement('article')
  article.classList.add('product');

  if (product.is_featured === 1) {
    article.classList.add('featured');
  }
  if (isOutOfStock) {
    article.classList.add('out-of-stock');
  }

  const productImage = document.createElement('div');
  productImage.className = 'product-image';

  if (isOutOfStock) {
        const mutedTag = document.createElement('span');
        mutedTag.className = 'tag tag-muted';
        mutedTag.textContent = 'Sold out';
        productImage.appendChild(mutedTag);
  } else {
      if (product.is_featured === 1) {
          const featuredTag = document.createElement('span');
          featuredTag.className = 'tag';
          featuredTag.textContent = 'Featured';
          productImage.appendChild(featuredTag);
      }
      if (discountPercent !== null) {
          const saleTag = document.createElement('span');
          saleTag.className = 'tag tag-sale';
          saleTag.textContent = `-${discountPercent}%`;
          productImage.appendChild(saleTag);
      }
    }
  
  const productBody = document.createElement('div')
  productBody.className = 'product-body'

  const title = document.createElement('h2');
  title.className = 'product-title';
  title.textContent = product.name;

  const desc = document.createElement('p');
  desc.className = 'product-desc';
  desc.textContent = product.description;

  const meta = document.createElement('p');
  meta.className = 'product-meta';
  const ratingText = `★ ${product.rating_average} (${product.rating_count})`;
  const stockText = isOutOfStock ? 'Out of stock' : `In stock: ${product.stock_quantity}`;
  meta.textContent = `${ratingText} · ${stockText}`;

  const productFooter = document.createElement('div');
  productFooter.className = 'product-footer';

  const priceParagraph = document.createElement('p');
  priceParagraph.className = 'price';

  if (discountPercent !== null) {
    const oldPriceSpan = document.createElement('span');
    oldPriceSpan.className = 'old-price';
    oldPriceSpan.textContent = `$${product.price.toFixed(2)}`;

    const saleSpan = document.createElement('span');
    saleSpan.className = 'sale';
    saleSpan.textContent = `$${product.sale_price.toFixed(2)}`;

    priceParagraph.appendChild(oldPriceSpan);
    priceParagraph.appendChild(document.createTextNode(' '));
    priceParagraph.appendChild(saleSpan);
    } else {
      priceParagraph.textContent = `$${product.price.toFixed(2)}`;
    }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-primary btn-sm';
  button.textContent = 'Add to cart';
  if (isOutOfStock) {
      button.disabled = true;
  }

  productFooter.appendChild(priceParagraph);
  productFooter.appendChild(button);

  productBody.appendChild(title);
  productBody.appendChild(desc);
  productBody.appendChild(meta);
  productBody.appendChild(productFooter);

  article.appendChild(productImage);
  article.appendChild(productBody);

  return article;
}

function updatePaginationControls() {
    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
}

function showError(message) {
  clearProducts();
  const errorElement = document.createElement('p');
  errorElement.textContent = message;
  productsSection.appendChild(errorElement);
}

async function loadProducts(page) {
  clearProducts()

  try {
    const token = localStorage.getItem(TOKEN_KEY)

    const response = await fetch(`${API_URL}?page=${page}&limit=${LIMIT}`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (response.status === 401) {
      logout()
      return
    }

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`)
    }

    const json = await response.json()

    json.data.forEach(product => {
      const productElement = createProductElement(product)
      productsSection.appendChild(productElement)
    })

    if (json.pagination) {
      currentPage = json.pagination.page;
      totalPages = json.pagination.totalPages;
      updatePaginationControls();
    }

  } catch {
    showError("Failed to display products")
  }
}
  
prevBtn.addEventListener('click', () => {
  if (currentPage > 1) {
      loadProducts(currentPage - 1);
  }
});

nextBtn.addEventListener('click', () => {
    if (currentPage < totalPages) {
        loadProducts(currentPage + 1);
    }
});

const token = localStorage.getItem(TOKEN_KEY)
const payload = token ? decodeToken(token) : null

if (payload) {
  showApp(payload)
} else {
  localStorage.removeItem(TOKEN_KEY)
  showLogin()
}


