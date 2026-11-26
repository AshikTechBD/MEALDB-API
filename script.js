const SEARCH_URL = 'https://www.themealdb.com/api/json/v1/1/search.php';
const RESULT_LIMIT = 5;

const form = document.querySelector('#meal-search');
const queryInput = document.querySelector('#meal-query');
const resultStatus = document.querySelector('#result-status');
const resultList = document.querySelector('#meal-results');
const cardTemplate = document.querySelector('#meal-card');

let activeSearch;

function buildMealCard(meal) {
  const card = cardTemplate.content.cloneNode(true);
  const photo = card.querySelector('.meal-photo');
  const meta = card.querySelector('.meal-meta');
  const link = card.querySelector('.meal-link');

  photo.src = meal.strMealThumb;
  photo.alt = meal.strMeal;
  meta.textContent = [meal.strCategory, meal.strArea].filter(Boolean).join(' · ');
  meta.hidden = !meta.textContent;
  link.textContent = meal.strMeal;
  link.href = `https://www.themealdb.com/meal/${encodeURIComponent(meal.idMeal)}`;

  return card;
}

async function searchMeals(query) {
  activeSearch?.abort();
  const controller = new AbortController();
  activeSearch = controller;

  const url = new URL(SEARCH_URL);
  url.searchParams.set('s', query);

  resultList.replaceChildren();
  resultList.setAttribute('aria-busy', 'true');
  delete resultStatus.dataset.state;
  resultStatus.textContent = `Searching for “${query}”…`;

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Meal search failed (${response.status})`);

    const { meals } = await response.json();
    if (controller.signal.aborted) return;

    const matches = meals ?? [];
    const visibleMeals = matches.slice(0, RESULT_LIMIT);
    resultList.replaceChildren(...visibleMeals.map(buildMealCard));

    const count = visibleMeals.length;
    if (!count) {
      resultStatus.textContent = `No meals found for “${query}”. Try another name.`;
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

queryInput.addEventListener('input', () => queryInput.setCustomValidity(''));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = queryInput.value.trim();

  if (!query) {
    queryInput.setCustomValidity('Enter a meal name to search.');
    queryInput.reportValidity();
    return;
  }

  queryInput.value = query;
  searchMeals(query);
});

searchMeals(queryInput.value);
