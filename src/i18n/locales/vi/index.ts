import blog from './blog.json';
import common from './common.json';
import contactPage from './contact-page.json';
import contentPage from './content-page.json';
import eventPage from './events.json';
import home from './home.json';
import joinPage from './join-page.json';
import login from './login.json';
import memberPage from './member-page.json';
import notFound from './not-found.json';

/** One file per page; `common` holds what several pages share. */
const vi = {
  common,
  home,
  contentPage,
  contactPage,
  joinPage,
  memberPage,
  blog,
  eventPage,
  login,
  notFound
};

export default vi;
