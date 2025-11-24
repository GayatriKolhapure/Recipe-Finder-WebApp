const SEARCH_API_URL = "https://www.themealdb.com/api/json/v1/1/search.php?s=";
const RANDOM_API_URL = "https://www.themealdb.com/api/json/v1/1/random.php";
const LOOKUP_API_URL = "https://www.themealdb.com/api/json/v1/1/lookup.php?i=";

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const randomBtn = document.getElementById("random-btn");
const resultsGrid = document.getElementById("results-grid");
const msgArea = document.getElementById("msg-area");
const modal = document.getElementById("recipe-modal");
const modalContent = document.getElementById("recipe-details-content");
const modalCloseBtn = document.getElementById("modal-close-btn");

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (query) {
    searchRecipes(query);
  } else {
    showMessage("Please enter a valid name...", true);
  }
});

async function searchRecipes(query) {
  showMessage(`Searching for "${query}"...`, false, true);
  resultsGrid.innerHTML = "";

  try {
    const response = await fetch(`${SEARCH_API_URL}${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error("Network error");
    const data = await response.json();
    clearMessage();
    console.log("data:", data);

    if (data.meals) {
      displayRecipes(data.meals);
    } else {
      showMessage(`No recipes found for "${query}"`);
    }
  } catch (error) {
    console.error(error);
    showMessage("Something went wrong, please try again...", true);
  }
}

function showMessage(message, isError = false, isLoading = false) {
  msgArea.textContent = message;
  msgArea.classList.remove("error", "loading");
  if (isError) msgArea.classList.add("error");
  if (isLoading) msgArea.classList.add("loading");
}

function clearMessage() {
  msgArea.textContent = "";
  msgArea.classList.remove("error", "loading");
  msgArea.classList.add("msg");
}

function displayRecipes(recipes) {
  if (!recipes || recipes.length === 0) {
    showMessage("No recipes to display");
    return;
  }

  recipes.forEach((recipe) => {
    // safety: make sure recipe exists
    if (!recipe) return;

    const recipeDiv = document.createElement("div");
    recipeDiv.classList.add("recipe-item");
    recipeDiv.dataset.id = recipe.idMeal || "";

    const mealThumb = recipe.strMealThumb || "";
    const mealName = recipe.strMeal || "Untitled";

    recipeDiv.innerHTML = `
      <img src="${escapeHtml(mealThumb)}" alt="${escapeHtml(mealName)}" loading="lazy">
      <h3>${escapeHtml(mealName)}</h3>
    `;

    resultsGrid.appendChild(recipeDiv);
  });
}

randomBtn.addEventListener("click", getRandomRecipe);

async function getRandomRecipe() {
  showMessage("Fetching a random recipe...", false, true);
  resultsGrid.innerHTML = "";

  try {
    const response = await fetch(RANDOM_API_URL);
    if (!response.ok) throw new Error("Network error");
    const data = await response.json();
    clearMessage();
    console.log("Random recipe data:", data);

    if (data.meals && data.meals.length > 0) {
      displayRecipes(data.meals);
    } else {
      showMessage("Could not fetch the random recipe, please try again...", true);
    }
  } catch (error) {
    console.error(error);
    showMessage("Failed to fetch random recipe, please check your internet connection...", true);
  }
}

function showModal() {
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  searchInput.focus();
}

resultsGrid.addEventListener("click", (e) => {
  const card = e.target.closest(".recipe-item");
  if (card) {
    const id = card.dataset.id;
    if (id) getRecipeDetails(id);
  }
});

async function getRecipeDetails(id) {
  modalContent.innerHTML = `<p class="msg-loading">Loading...</p>`;
  showModal();

  try {
    const response = await fetch(`${LOOKUP_API_URL}${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error("Failed to fetch recipe details");
    const data = await response.json();
    console.log("Recipe details data:", data);

    if (data.meals && data.meals.length > 0) {
      displayRecipeDetails(data.meals[0]);
    } else {
      modalContent.innerHTML = `<p class="msg-error">Could not load recipe details.</p>`;
    }
  } catch (error) {
    console.error(error);
    modalContent.innerHTML = `<p class="msg-error">Failed to load recipe details. Please try again.</p>`;
  }
}

modalCloseBtn.addEventListener("click", closeModal);

modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

function displayRecipeDetails(recipe) {
  const ingredients = [];

  for (let i = 1; i <= 20; i++) {
    const ingRaw = recipe[`strIngredient${i}`];
    const measureRaw = recipe[`strMeasure${i}`];
    if (ingRaw && ingRaw.trim()) {
      const ingredient = ingRaw.trim();
      const measure = measureRaw ? measureRaw.trim() : "";
      ingredients.push(`<li>${escapeHtml(measure)} ${escapeHtml(ingredient)}</li>`);
    } else {
      break;
    }
  }

  const categoryHTML = recipe.strCategory ? `<p><strong>Category:</strong> ${escapeHtml(recipe.strCategory)}</p>` : "";
  const areaHTML = recipe.strArea ? `<p><strong>Cuisine:</strong> ${escapeHtml(recipe.strArea)}</p>` : "";
  const ingredientsHTML = ingredients.length > 0 ? `<h3>Ingredients:</h3><ul>${ingredients.join("")}</ul>` : "";
  const instructionsHTML = recipe.strInstructions ? `<h3>Instructions:</h3><p>${escapeHtml(recipe.strInstructions).replace(/\r?\n/g, "<br>")}</p>` : "";
  const youtubeHTML = recipe.strYoutube ? `<h3>Video Recipe</h3><div class="video-wrapper"><a href="${escapeHtml(recipe.strYoutube)}" target="_blank" rel="noopener">Watch on YouTube</a></div>` : "";
  const sourceHTML = recipe.strSource ? `<h3>Source</h3><div class="source-link"><a href="${escapeHtml(recipe.strSource)}" target="_blank" rel="noopener">View Full Recipe</a></div>` : "";

  modalContent.innerHTML = `
    <h2>${escapeHtml(recipe.strMeal || "Untitled")}</h2>
    <img src="${escapeHtml(recipe.strMealThumb || "")}" alt="${escapeHtml(recipe.strMeal || "Recipe image")}">
    ${categoryHTML}
    ${areaHTML}
    ${ingredientsHTML}
    ${instructionsHTML}
    ${youtubeHTML}
    ${sourceHTML}
  `;
}

function escapeHtml(str) {
  if (!str && str !== 0) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
