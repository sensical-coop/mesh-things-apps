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
      "Mesh Things is a storage and data layer for Meshtastic networks. It receives telemetry over MQTT, stores it and processes it, and you can deploy it locally on a Raspberry Pi or on a cloud server.",
  },
  shareQuestion: { id: "page.home.faq.share.q", defaultMessage: "Can data be shared across instances?" },
  shareAnswer: {
    id: "page.home.faq.share.a",
    defaultMessage: "Yes, you can keep your data local or send it to a cloud server.",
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
  { question: messages.shareQuestion, answer: messages.shareAnswer },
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
        <details key={question.id} className="group border-t">
          <summary className="landing-question">
            <FormattedMessage {...question} />
            <RiAddLine aria-hidden className="size-7 shrink-0 group-open:hidden" />
            <RiSubtractLine aria-hidden className="hidden size-7 shrink-0 group-open:block" />
          </summary>
          <p className="landing-text pr-12 pb-7 text-text-secondary">
            <FormattedMessage {...answer} values={repositoryLinks} />
          </p>
        </details>
      ))}
    </LandingSplitSection>
  );
}
