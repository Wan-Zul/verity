// The downloadable resume: single column, plain text, built-in Helvetica so ATS
// parsers read it cleanly. Layout follows the user's sample resume.
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { ResumeDoc } from "@/lib/resume-doc";

const ink = "#1a1a1a";
const grey = "#555555";

const s = StyleSheet.create({
  page: { paddingVertical: 36, paddingHorizontal: 42, fontFamily: "Helvetica", fontSize: 9.5, color: ink, lineHeight: 1.35 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  name: { fontFamily: "Helvetica-Bold", fontSize: 16, textTransform: "uppercase", marginBottom: 3 },
  headline: { fontFamily: "Helvetica-Bold", fontSize: 10, marginBottom: 2 },
  contact: { fontSize: 8.5, color: grey },
  photo: { width: 72, height: 88, objectFit: "cover", marginLeft: 16 },
  section: { marginTop: 10 },
  heading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    textTransform: "uppercase",
    borderBottomWidth: 0.75,
    borderBottomColor: "#777777",
    paddingBottom: 2,
    marginBottom: 5,
  },
  para: { textAlign: "justify" },
  skillLine: { marginBottom: 2 },
  bold: { fontFamily: "Helvetica-Bold" },
  entry: { marginBottom: 6 },
  entryTop: { flexDirection: "row", justifyContent: "space-between" },
  entryTitle: { fontFamily: "Helvetica-Bold", flex: 1, paddingRight: 8 },
  entryPeriod: { fontFamily: "Helvetica-Bold" },
  subtitle: { fontFamily: "Helvetica-Oblique", color: grey },
  bulletRow: { flexDirection: "row", paddingLeft: 8, marginTop: 1 },
  bulletDot: { width: 9 },
  bulletText: { flex: 1 },
});

function Bullet({ children }: { children: string }) {
  return (
    <View style={s.bulletRow} wrap={false}>
      <Text style={s.bulletDot}>•</Text>
      <Text style={s.bulletText}>{children}</Text>
    </View>
  );
}

export function ResumePdf({ doc, photo }: { doc: ResumeDoc; photo: { data: Buffer; format: "jpg" | "png" } | null }) {
  return (
    <Document title={`${doc.name} resume`} author={doc.name}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{doc.name}</Text>
            {doc.headline ? <Text style={s.headline}>{doc.headline}</Text> : null}
            {doc.contact.length > 0 ? <Text style={s.contact}>{doc.contact.join(" · ")}</Text> : null}
          </View>
          {photo ? <Image style={s.photo} src={photo} /> : null}
        </View>

        {doc.summary ? (
          <View style={s.section}>
            <Text style={s.heading}>Professional summary</Text>
            <Text style={s.para}>{doc.summary}</Text>
          </View>
        ) : null}

        {doc.skillGroups.length > 0 ? (
          <View style={s.section}>
            <Text style={s.heading}>Skills</Text>
            {doc.skillGroups.map((g) => (
              <Text key={g.category} style={s.skillLine}>
                <Text style={s.bold}>{g.category}: </Text>
                {g.items.join(" · ")}
              </Text>
            ))}
          </View>
        ) : null}

        {doc.sections.map((sec) => (
          <View key={sec.title} style={s.section}>
            <Text style={s.heading}>{sec.title}</Text>
            {sec.kind === "entries"
              ? sec.entries.map((e, i) => (
                  <View key={i} style={s.entry} wrap={e.bullets.length > 3}>
                    <View style={s.entryTop}>
                      <Text style={s.entryTitle}>{e.title}</Text>
                      {e.period ? <Text style={s.entryPeriod}>{e.period}</Text> : null}
                    </View>
                    {e.subtitle ? <Text style={s.subtitle}>{e.subtitle}</Text> : null}
                    {e.bullets.map((b, j) => (
                      <Bullet key={j}>{b}</Bullet>
                    ))}
                  </View>
                ))
              : sec.lines.map((l, i) => <Bullet key={i}>{l}</Bullet>)}
          </View>
        ))}
      </Page>
    </Document>
  );
}

export function renderResumePdf(doc: ResumeDoc, photo: { data: Buffer; format: "jpg" | "png" } | null) {
  return renderToBuffer(<ResumePdf doc={doc} photo={photo} />);
}
