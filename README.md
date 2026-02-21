# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv create --template minimal --types ts --install npm .
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

### Orion backend integration (Drive real)

Create a `.env` in this frontend with:

```env
PUBLIC_ORION_API_BASE_URL=http://127.0.0.1:8000
PUBLIC_DRIVE_FOLDERS=Aulas:<FOLDER_ID_1>;Eventos:<FOLDER_ID_2>
```

- `PUBLIC_ORION_API_BASE_URL`: Orion backend URL.
- `PUBLIC_DRIVE_FOLDERS`: list of Drive folders shown to users (`Nome:ID` separated by `;`).

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
