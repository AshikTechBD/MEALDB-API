# Meal Scout

Meal Scout is a single-page recipe finder powered by [TheMealDB](https://www.themealdb.com/). Search by meal name, main ingredient, or category to see the first five matches in API order, with a TheMealDB photo for each meal.

## Run it

Open `index.html` in a browser with internet access. No installation or build step is needed.

The page starts with a search for **chicken**. Choose what to search by and enter a term, or use a quick pick such as **Chicken breast** or **Seafood**. Select **View recipe** to see measured ingredients, cooking instructions, and links to TheMealDB and any recipe video or original source the API provides.

## API

The site uses the public educational key `1` for [TheMealDB v1 API](https://www.themealdb.com/api.php):

| Feature | Endpoint |
| --- | --- |
| Meal name | `search.php?s=chicken` |
| Main ingredient | `filter.php?i=chicken_breast` |
| Category | `filter.php?c=Seafood` |
| Recipe details | `lookup.php?i=52795` |

Meal photos are loaded directly from the `strMealThumb` URLs in the response. Recipe details are fetched when a card is opened.
