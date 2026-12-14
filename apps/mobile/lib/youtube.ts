import { youtubeId } from "@field/shared";
export function playerSource(id: string, applicationId: string | null) {
  if (
    !youtubeId.safeParse(id).success ||
    !applicationId ||
    !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(applicationId)
  )
    return null;
  const origin = "https://" + applicationId.toLowerCase();
  const src =
    "https://www.youtube.com/embed/" +
    id +
    "?enablejsapi=1&amp;playsinline=1&amp;origin=" +
    encodeURIComponent(origin);
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body,iframe{margin:0;width:100%;height:100%;border:0;display:block;background:black}</style></head><body>
 <iframe id="player" title="YouTube video player" src="${src}" allow="autoplay; encrypted-media; fullscreen; accelerometer; gyroscope" allowfullscreen></iframe>
 <script>
 function send(event,code){window.ReactNativeWebView.postMessage(JSON.stringify({id:"${id}",event:event,code:code}));}
 function onYouTubeIframeAPIReady(){new YT.Player('player',{events:{
 onReady:function(e){send('ready');e.target.playVideo();},
 onAutoplayBlocked:function(){send('blocked');},
 onStateChange:function(e){if(e.data===YT.PlayerState.PLAYING)send('playing');},
 onError:function(e){send('error',e.data);}
 }});}
 </script><script src="https://www.youtube.com/iframe_api"></script></body></html>`;
  return { html, baseUrl: origin + "/" };
}
export function playerEvent(
  raw: string,
  id: string,
):
  | { event: "playing" | "ready" | "blocked" }
  | { event: "error"; message: string }
  | undefined {
  try {
    const e = JSON.parse(raw);
    if (e.id !== id) return;
    if (e.event === "ready" || e.event === "playing" || e.event === "blocked")
      return { event: e.event };
    if (e.event === "error") {
      const messages: Record<number, string> = {
        2: "This video ID is invalid.",
        5: "YouTube could not play this video here.",
        100: "This video was removed or made private.",
        101: "The owner has disabled embedded playback.",
        150: "The owner has disabled embedded playback.",
        153: "YouTube could not verify the player’s app identity.",
      };
      return {
        event: "error",
        message:
          (Number.isInteger(e.code) ? messages[e.code] : undefined) ??
          "YouTube could not play this video. Try opening it in YouTube.",
      };
    }
  } catch {
    /* Ignore unrelated or malformed WebView messages. */
  }
}
