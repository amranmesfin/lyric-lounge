// Selectors
const form = document.getElementById('form');
const search = document.getElementById('search');
const result = document.getElementById('result');
const more = document.getElementById('more');

const apiURL = 'https://api.lyrics.ovh';

let lastResults = null;

// Show a message in the results area
function showMessage(text) {
  result.innerHTML = '';
  more.innerHTML = '';
  const p = document.createElement('p');
  p.textContent = text;
  result.append(p);
}

// Search by song or artist
async function searchSongs(term) {
  showMessage('Searching...');
  try {
    const res = await fetch(`${apiURL}/suggest/${encodeURIComponent(term)}`);
    const data = await res.json();
    showDataSafe(data);
  } catch (err) {
    showMessage('The lyrics server is busy. Please try again in a few seconds.');
  }
}

// Get previous and next songs (uses JSONP because Deezer blocks fetch)
function getMoreSongs(url) {
  showMessage('Loading more songs...');

  const link = new URL(url.replace('http://', 'https://'));
  link.searchParams.set('output', 'jsonp');
  link.searchParams.set('callback', 'showMoreSongs');

  const script = document.createElement('script');
  script.src = link;
  script.onload = () => script.remove();
  script.onerror = () => showMessage('Could not load more songs. Please try again.');
  document.body.append(script);
}

// Deezer calls this function with the next page of songs
function showMoreSongs(data) {
  showDataSafe(data);
}

// Show song and artist in the DOM
function showDataSafe(lyrics) {
  result.innerHTML = '';
  more.innerHTML = '';

  if (!lyrics.data || lyrics.data.length === 0) {
    showMessage('No songs found. Try another search!');
    return;
  }

  lastResults = lyrics;

  const ul = document.createElement('ul');
  ul.className = 'songs';

  lyrics.data.forEach((song) => {
    const li = document.createElement('li');

    const cover = document.createElement('img');
    cover.src = song.album.cover_small;
    cover.alt = song.album.title;
    li.appendChild(cover);

    const span = document.createElement('span');

    const strong = document.createElement('strong');
    strong.textContent = song.artist.name;

    span.appendChild(strong);
    span.appendChild(document.createTextNode(` - ${song.title}`));
    li.appendChild(span);

    const button = document.createElement('button');
    button.className = 'btn';
    button.textContent = 'Get Lyrics';
    button.dataset.artist = song.artist.name;
    button.dataset.songtitle = song.title;

    li.appendChild(button);
    ul.appendChild(li);
  });

  result.appendChild(ul);

  if (lyrics.prev) {
    const prevButton = document.createElement('button');
    prevButton.className = 'btn';
    prevButton.textContent = 'Prev';
    prevButton.addEventListener('click', () => getMoreSongs(lyrics.prev));
    more.appendChild(prevButton);
  }

  if (lyrics.next) {
    const nextButton = document.createElement('button');
    nextButton.className = 'btn';
    nextButton.textContent = 'Next';
    nextButton.addEventListener('click', () => getMoreSongs(lyrics.next));
    more.appendChild(nextButton);
  }
}

// Get lyrics for song
async function getLyricsSafe(artist, songTitle) {
  showMessage('Finding lyrics...');

  let data;
  try {
    const res = await fetch(
      `${apiURL}/v1/${encodeURIComponent(artist)}/${encodeURIComponent(songTitle)}`
    );
    data = await res.json();
  } catch (err) {
    data = { error: 'The lyrics server is busy. Please try again.' };
  }

  result.innerHTML = '';
  more.innerHTML = '';

  // Back button to return to the song list
  const backButton = document.createElement('button');
  backButton.className = 'btn';
  backButton.id = 'back-btn';
  backButton.textContent = '← Back to results';
  more.append(backButton);

  if (data.error) {
    const errorMessage = document.createElement('p');
    errorMessage.textContent = data.error;
    result.append(errorMessage);
    return;
  }

  // Create heading
  const heading = document.createElement('h2');
  const strong = document.createElement('strong');
  strong.textContent = artist;

  heading.append(strong, ` - ${songTitle}`);
  result.append(heading);

  // Create lyrics block with line breaks
  const span = document.createElement('span');
  span.className = 'lyrics';
  const lines = data.lyrics.split(/\r\n|\r|\n/);
  lines.forEach((line, index) => {
    span.append(line);
    if (index < lines.length - 1) {
      span.append(document.createElement('br'));
    }
  });

  result.append(span);
}

// Event listeners
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const searchTerm = search.value.trim();

  if (!searchTerm) {
    alert('Please type in a search term');
  } else {
    searchSongs(searchTerm);
  }
});

// Get lyrics button click
result.addEventListener('click', (e) => {
  const clickedEl = e.target;

  if (clickedEl.tagName === 'BUTTON') {
    const artist = clickedEl.getAttribute('data-artist');
    const songTitle = clickedEl.getAttribute('data-songtitle');

    getLyricsSafe(artist, songTitle);
  }
});

// Back to results button click
more.addEventListener('click', (e) => {
  if (e.target.id === 'back-btn' && lastResults) {
    showDataSafe(lastResults);
  }
});
