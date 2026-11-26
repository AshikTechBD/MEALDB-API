# Meal Scout

Meal Scout is a single-page recipe finder powered by [TheMealDB](https://www.themealdb.com/). It shows the first five matches in the order the API returns them, with a photo and a recipe link for each meal.

## Run it

Open `index.html` in a browser with internet access. No installation or build step is needed.

The page starts with a search for **chicken**. Enter another meal name, such as **chicken handi** or **pizza**, and click **Search** or press **Enter**.

## API

The site uses TheMealDB's [search-by-name endpoint](https://www.themealdb.com/api.php) with the public educational key `1`. Meal photos are loaded directly from the `strMealThumb` URLs in the response.
