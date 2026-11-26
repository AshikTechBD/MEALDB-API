const API_ROOT = 'https://www.themealdb.com/api/json/v1/1/';
const RESULT_LIMIT = 5;
const SEARCH_MODES = {
  name: { path: 'search.php', key: 's', label: 'Meal name', hint: 'Try chicken or pasta' },
  ingredient: { path: 'filter.php', key: 'i', label: 'Main ingredient', hint: 'Try chicken breast or salmon' },
  category: { path: 'filter.php', key: 'c', label: 'Category', hint: 'Try seafood or vegetarian' },
};

const form = document.querySelector('#meal-search');
const modeInput = document.querySelector('#meal-mode');
const queryInput = document.querySelector('#meal-query');
const queryLabel = document.querySelector('#meal-query-label');
const resultStatus = document.querySelector('#result-status');
const resultList = document.querySelector('#meal-results');
const cardTemplate = document.querySelector('#meal-card');

const recipeDialog = document.querySelector('#recipe-dialog');
const recipeTitle = document.querySelector('#recipe-title');
const recipeMeta = document.querySelector('#recipe-meta');
const recipePage = document.querySelector('#recipe-page');
const recipeVideo = document.querySelector('#recipe-video');
const recipeSource = document.querySelector('#recipe-source');
const recipeStatus = document.querySelector('#recipe-status');
const recipeContent = document.querySelector('#recipe-content');
const recipePhoto = document.querySelector('#recipe-photo');
const ingredientsList = document.querySelector('#recipe-ingredients');
const ingredientsEmpty = document.querySelector('#ingredients-empty');
const instructionsList = document.querySelector('#recipe-instructions');

let activeSearch;
let activeRecipe;

async function requestMeals(path, key, value, signal) {
  const url = new URL(path, API_ROOT);
  url.searchParams.set(key, value);

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`TheMealDB request failed (${response.status})`);

  const { meals } = await response.json();
  if (meals == null) return [];
  if (!Array.isArray(meals)) throw new Error('Unexpected TheMealDB response');
  return meals;
}

function showMealMeta(element, meal) {
  element.textContent = [meal.strCategory, meal.strArea].filter(Boolean).join(' · ');
  element.hidden = !element.textContent;
}

function buildMealCard(meal) {
  const card = cardTemplate.content.cloneNode(true);
  const photo = card.querySelector('.meal-photo');
  const openButton = card.querySelector('.meal-open');

  photo.src = meal.strMealThumb;
  photo.alt = meal.strMeal;
  showMealMeta(card.querySelector('.meal-meta'), meal);
  card.querySelector('.meal-name').textContent = meal.strMeal;
  openButton.setAttribute('aria-label', `View recipe: ${meal.strMeal}`);
  openButton.addEventListener('click', () => showRecipe(meal));

  return card;
}

async function searchMeals(mode, query) {
  activeSearch?.abort();
  const controller = new AbortController();
  activeSearch = controller;

  const { path, key } = SEARCH_MODES[mode];
  const term = mode === 'name' ? query : query.replace(/\s+/g, '_');

  resultList.replaceChildren();
  resultList.setAttribute('aria-busy', 'true');
  delete resultStatus.dataset.state;
  resultStatus.textContent = `Searching for “${query}”…`;

  try {
    const matches = await requestMeals(path, key, term, controller.signal);
    if (controller.signal.aborted) return;

    const visibleMeals = matches.slice(0, RESULT_LIMIT);
    resultList.replaceChildren(...visibleMeals.map(buildMealCard));

    const count = visibleMeals.length;
    if (!count) {
      resultStatus.dataset.state = 'empty';
      resultStatus.textContent = `No meals found for “${query}”. Try another search or a quick pick.`;
    } else if (matches.length > count) {
      resultStatus.textContent = `Showing the first ${count} of ${matches.length} meals for “${query}”.`;
    } else {
      resultStatus.textContent = `${count} ${count === 1 ? 'meal' : 'meals'} found for “${query}”.`;
    }
  } catch {
    if (!controller.signal.aborted) {
      resultStatus.dataset.state = 'error';
      resultStatus.textContent = 'Could not load meals. Please try again.';
    }
  } finally {
    if (activeSearch === controller) {
      resultList.removeAttribute('aria-busy');
      activeSearch = undefined;
    }
  }
}

function setRecipeLink(link, value) {
  link.hidden = true;
  link.removeAttribute('href');

  if (!value?.trim()) return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
    link.href = url.href;
    link.hidden = false;
  } catch {
    // Some meals don't have a usable source URL.
  }
}

function renderRecipe(meal) {
  recipeTitle.textContent = meal.strMeal;
  showMealMeta(recipeMeta, meal);
  recipePhoto.src = meal.strMealThumb;
  recipePhoto.alt = meal.strMeal;
  setRecipeLink(recipeVideo, meal.strYoutube);
  setRecipeLink(recipeSource, meal.strSource);

  const ingredients = [];
  for (let slot = 1; slot <= 20; slot++) {
    const ingredient = meal[`strIngredient${slot}`]?.trim();
    if (!ingredient) continue;

    const item = document.createElement('li');
    const name = document.createElement('span');
    const measure = document.createElement('span');
    name.textContent = ingredient;
    measure.className = 'ingredient-measure';
    measure.textContent = meal[`strMeasure${slot}`]?.trim() ?? '';
    item.append(name, measure);
    ingredients.push(item);
  }
  ingredientsList.replaceChildren(...ingredients);
  ingredientsEmpty.hidden = ingredients.length > 0;

  const directions = (meal.strInstructions ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!directions.length) directions.push('Cooking instructions are not listed for this meal.');
  instructionsList.replaceChildren(...directions.map(line => {
    const paragraph = document.createElement('p');
    paragraph.textContent = line;
    return paragraph;
  }));

  recipeContent.hidden = false;
}

async function showRecipe(meal) {
  activeRecipe?.abort();
  const controller = new AbortController();
  activeRecipe = controller;

  recipeTitle.textContent = meal.strMeal;
  showMealMeta(recipeMeta, meal);
  recipePage.href = `https://www.themealdb.com/meal/${encodeURIComponent(meal.idMeal)}`;
  setRecipeLink(recipeVideo);
  setRecipeLink(recipeSource);
  recipeContent.hidden = true;
  recipeStatus.textContent = 'Loading recipe…';
  if (!recipeDialog.open) recipeDialog.showModal();
  recipeDialog.scrollTop = 0;

  try {
    const [details] = await requestMeals('lookup.php', 'i', meal.idMeal, controller.signal);
    if (controller.signal.aborted || !recipeDialog.open) return;
    if (!details) throw new Error('Recipe not found');
    renderRecipe(details);
    recipeStatus.textContent = '';
  } catch {
    if (!controller.signal.aborted && recipeDialog.open) {
      recipeStatus.textContent = 'Could not load the recipe. Try again or open it on TheMealDB.';
    }
  } finally {
    if (activeRecipe === controller) activeRecipe = undefined;
  }
}

function updateSearchField() {
  const { label, hint } = SEARCH_MODES[modeInput.value];
  queryLabel.textContent = label;
  queryInput.placeholder = hint;
  queryInput.setCustomValidity('');
}

modeInput.addEventListener('change', updateSearchField);
queryInput.addEventListener('input', () => queryInput.setCustomValidity(''));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = queryInput.value.trim();

  if (!query) {
    queryInput.setCustomValidity('Enter a search term.');
    queryInput.reportValidity();
    return;
  }

  queryInput.value = query;
  searchMeals(modeInput.value, query);
});

document.querySelectorAll('.quick-pick').forEach(button => {
  button.addEventListener('click', () => {
    modeInput.value = button.dataset.mode;
    queryInput.value = button.dataset.query;
    updateSearchField();
    form.requestSubmit();
  });
});

recipeDialog.addEventListener('close', () => {
  if (!recipeDialog.open) activeRecipe?.abort();
});

updateSearchField();
searchMeals(modeInput.value, queryInput.value);
