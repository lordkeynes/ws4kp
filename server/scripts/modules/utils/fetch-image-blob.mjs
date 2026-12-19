import rewriteUrl from './url-rewrite.mjs';

// mesonet answers archive image requests with a redirect to this host. the redirect carries no
// Access-Control-Allow-Origin header, so a browser blocks a direct cross-origin fetch of it even
// though the image on this host does allow it. used as a fallback when there is no proxy server
const MESONET_HOST = 'mesonet.agron.iastate.edu';
const MESONET_ARCHIVE_HOST = 'iem.weather.im';

const getBlob = async (url) => {
	const response = await fetch(url);
	// test response
	if (!response.ok) throw new Error(`Unable to fetch radar error ${response.status} ${response.statusText} from ${response.url}`);
	// get the blob
	return response.blob();
};

// both fetch steps combined to allow for other image processing work to be done in parallel efficiently
// through the caching proxy when it's available: the browser then only talks to its own origin before
// the redirect, and the final image allows cross-origin reads
const fetchImageBlob = async (url) => {
	try {
		return await getBlob(rewriteUrl(url));
	} catch (error) {
		// a TypeError is a network or CORS failure, an HTTP error status (such as a 404 for an image
		// that isn't published yet) is passed on unchanged
		const original = new URL(url);
		if (error.name !== 'TypeError' || original.hostname !== MESONET_HOST) throw error;
		original.hostname = MESONET_ARCHIVE_HOST;
		return getBlob(original);
	}
};

export default fetchImageBlob;
