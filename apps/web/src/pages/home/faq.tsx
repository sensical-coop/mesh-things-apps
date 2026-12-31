import { RiAddLine, RiSubtractLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { defineMessages, FormattedMessage } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { repositoryLinks } from "./repository-links";
import { LandingSplitSection } from "./split-section";

const messages = defineMessages({
  whatQuestion: { id: "page.home.faq.what.q", defaultMessage: "What is Mesh Things?" },
  whatAnswer: {
    id: "page.home.faq.what.a",
    defaultMessage:
      "Mesh Things is a data platform for Meshtastic networks. It ingests telemetry over MQTT, stores it and processes it. It can receive data from an external MQTT broker, or from mqtt.sensical.es, and forward data in real time. It offers a REST API and S3 storage for advanced data solutions.",
  },
  whyQuestion: { id: "page.home.faq.why.q", defaultMessage: "Why Mesh Things?" },
  whyAnswer: {
    id: "page.home.faq.why.a",
    defaultMessage:
      "Mesh networks offer incredible features and their popularity is on the rise. Mesh Things exists to provide professional data solutions open for anyone to use. When anyone can make an app with AI in 5 minutes, we think that details are what matter.",
  },
  plansQuestion: { id: "page.home.faq.plans.q", defaultMessage: "How can I request a plan?" },
  plansAnswer: {
    id: "page.home.faq.plans.a",
    defaultMessage:
      "You can start on the Free plan and request a larger one from your user profile in the console. Plan requests are reviewed by people and can take a few hours.",
  },
  openQuestion: { id: "page.home.faq.open.q", defaultMessage: "Is the platform open source?" },
  openAnswer: {
    id: "page.home.faq.open.a",
    defaultMessage:
      "Yes, the code for <platform>the platform</platform> and for <apps>its front-end application</apps> is on GitHub under the AGPL-3.0 licence.",
  },
  signInQuestion: { id: "page.home.faq.signIn.q", defaultMessage: "Who can sign in?" },
  signInAnswer: {
    id: "page.home.faq.signIn.a",
    defaultMessage:
      "Anyone can register an account and start on the Free plan. Contact us for more information and deployment options.",
  },
});

const faqs: ReadonlyArray<{ question: MessageDescriptor; answer: MessageDescriptor }> = [
  { question: messages.whatQuestion, answer: messages.whatAnswer },
  { question: messages.whyQuestion, answer: messages.whyAnswer },
  { question: messages.plansQuestion, answer: messages.plansAnswer },
  { question: messages.openQuestion, answer: messages.openAnswer },
  { question: messages.signInQuestion, answer: messages.signInAnswer },
];

export function LandingFaq(): ReactElement {
  return (
    <LandingSplitSection
      id={LANDING_SECTIONS.faq}
      className="landing-section-end"
      heading={<FormattedMessage id="page.home.faq.heading" defaultMessage="Frequently asked questions" />}
    >
      {faqs.map(({ question, answer }) => (
        <details key={question.id} className="landing-faq group border-t">
          <summary className="landing-question">
            <FormattedMessage {...question} />
            <RiAddLine aria-hidden className="size-7 shrink-0 group-open:hidden" />
            <RiSubtractLine aria-hidden className="hidden size-7 shrink-0 group-open:block" />
          </summary>
          <div className="overflow-hidden">
            <p className="landing-text pr-12 pb-7 text-text-secondary">
              <FormattedMessage {...answer} values={repositoryLinks} />
            </p>
          </div>
        </details>
      ))}
    </LandingSplitSection>
  );
}
