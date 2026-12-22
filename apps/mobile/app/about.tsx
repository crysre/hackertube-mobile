import { Alert, Linking, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Action, Copy, Heading, Screen } from "../components/ui";
import { appName } from "@field/shared";
import notices from "../assets/notices.json";
import { useState } from "react";
import { bundledCatalogue } from "../lib/catalogueMode";

export default function About() {
  const [show, setShow] = useState(false);
  function visit(url: string) {
    void Linking.openURL(url).catch(() => Alert.alert("Could not open link"));
  }
  return (
    <Screen>
      <Action
        back
        label="Back"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/library")
        }
      />
      <ScrollView>
        <Heading>About {appName}</Heading>
        <View style={{ paddingHorizontal: 20, paddingBottom: 32, gap: 14 }}>
          <Copy>
            An independent reader for videos recommended on Hacker News.
            Fieldnotes has no official affiliation with HackerTube, Hacker News,
            Y Combinator, Andrej Karpathy or YouTube.
          </Copy>
          <Copy title>Dataset credits</Copy>
          <Copy>
            Catalogue and recommendation data come from HackerTube and the
            open-index/hacker-news archive under ODC-By 1.0. Hacker News
            comments belong to their authors. Video titles and channel names
            belong to their creators.
          </Copy>
          <Action
            label="HackerTube dataset"
            onPress={() => visit("https://hackertube.org/about")}
          />
          <Action
            label="Source HN archive"
            onPress={() =>
              visit("https://huggingface.co/datasets/open-index/hacker-news")
            }
          />
          <Action
            label="Read the dataset licence"
            onPress={() =>
              visit("https://opendatacommons.org/licenses/by/1-0/")
            }
          />
          <Copy title>Privacy policy</Copy>
          <Copy>
            Your saves, likes, watch history, recent searches and topic
            preferences stay on this device. Home ranks recommendations locally.{" "}
            {bundledCatalogue
              ? "The catalogue is stored on this device. Searches and filters run offline."
              : "Catalogue requests send the requested page, search text or filters to the API. The service uses IP addresses for rate limiting and logs request paths, status and timing."}
          </Copy>
          <Copy>
            Loading thumbnails and playing videos connects to YouTube
            infrastructure. The embedded player receives the app identifier.
            Opening a discussion connects to Hacker News. You can clear watch
            history in Library. Removing the app removes its local data, subject
            to device backup settings.
          </Copy>
          <Action
            label="Google privacy policy"
            onPress={() => visit("https://policies.google.com/privacy")}
          />
          <Action
            label={show ? "Hide open-source licences" : "Open-source licences"}
            selected={show}
            onPress={() => setShow(!show)}
          />
          {show &&
            notices.map((n) => (
              <View key={n.names} style={{ gap: 6 }}>
                <Copy title>{n.names}</Copy>
                <Copy muted>{n.text}</Copy>
              </View>
            ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
