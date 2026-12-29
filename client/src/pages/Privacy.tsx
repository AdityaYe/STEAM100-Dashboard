const CONTACT_URL =
  "https://github.com/AdityaYe/STEAM100-Dashboard/issues";

const Privacy = () => (
  <article className="panel privacy-page">
    <header className="discover-header">
      <div className="discover-header-copy">
        <h2 className="discover-title">Privacy</h2>
        <p className="discover-subtitle">Last updated December 30, 2026</p>
      </div>
    </header>

    <div className="privacy-body">
      <p>
        You can use STEAM100 without an account. If you make one, we save only
        what the site needs to work. We show no ads, use no tracking or
        analytics tools, and do not sell your data.
      </p>

      <h3>What we save when you have an account</h3>
      <ul>
        <li>Your username and email address.</li>
        <li>
          If you sign up with a password: a scrambled (hashed) version of it.
          We cannot read the original.
        </li>
        <li>
          If you sign in with Google: your Google ID, and the name and email
          Google gives us. We never see your Google password, and we cannot
          read your Gmail, Drive or contacts.
        </li>
        <li>The games you save, rate or recommend, and when.</li>
      </ul>

      <h3>What stays in your browser</h3>
      <ul>
        <li>Your theme and the country you picked for prices.</li>
        <li>
          While you are logged in: your name, email and a login key, plus one
          cookie that keeps you logged in for up to 7 days.
        </li>
      </ul>
      <p>
        We guess your country from your device&apos;s time zone to show local
        prices. It is sent with requests for games, but not saved with your
        account.
      </p>

      <h3>Other services involved</h3>
      <ul>
        <li>
          Vercel, Render and MongoDB Atlas run the site and store its data.
          Like any web host, they can see technical data such as your IP
          address.
        </li>
        <li>Google, only if you choose to sign in with it.</li>
        <li>
          Steam, whose servers deliver the game pictures, and CheapShark,
          which your browser asks for store prices when you open a game.
        </li>
      </ul>

      <h3>Why Google may email you</h3>
      <p>
        Google itself sends a notice when you use your Google account with a
        new site. You can remove STEAM100&apos;s access at any time in your{" "}
        <a
          href="https://myaccount.google.com/connections"
          target="_blank"
          rel="noreferrer"
        >
          Google account settings
        </a>
        .
      </p>

      <h3>Seeing or deleting your data</h3>
      <p>
        We keep your account until you delete it. To do that, open your
        profile menu, choose Manage Profile, then Delete account. This erases
        your account, favorites and ratings right away; the database host may
        keep backups for a short time.
      </p>
      <p>
        For a copy of your data or any question,{" "}
        <a href={CONTACT_URL} target="_blank" rel="noreferrer">
          contact us on GitHub
        </a>
        . Messages there are public, so please leave out your email address;
        we will agree on a private way to confirm the account is yours.
      </p>
    </div>
  </article>
);

export default Privacy;
