"use client";

import type { ReactNode } from "react";
import { FounderBackgroundListField } from "./FounderBackgroundListField";
import { FounderNoteAboutSection } from "./FounderNoteAboutSection";
import { FounderNoteHero } from "./FounderNoteHero";
import { FounderNoteSidebarRail } from "./FounderNoteSidebarRail";
import { FounderNoteWorkspaceRail } from "./FounderNoteWorkspaceRail";
import type { FounderNoteSurfaceViewProps } from "./founder-note-view-types";

function SurfaceSection({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5 border-t border-[rgba(27,27,24,0.08)] pt-10">
      {children}
    </section>
  );
}

export function FounderNoteSurfaceView(props: FounderNoteSurfaceViewProps) {
  const rail = props.variant === "workspace"
    ? (
      <FounderNoteWorkspaceRail
        canEdit={props.canEdit}
        developmentField={props.developmentField}
        facts={props.facts}
        links={props.links}
        lookingForField={props.lookingForField}
        strengthsField={props.strengthsField}
      />
    )
    : (
      <FounderNoteSidebarRail
        canEdit={props.canEdit}
        developmentField={props.developmentField}
        lookingForField={props.lookingForField}
      />
    );

  return (
    <div className="grid gap-14">
      <FounderNoteHero
        canEdit={props.canEdit}
        cohortLabel={props.cohortLabel}
        locationField={props.locationField}
        nameField={props.nameField}
        roleField={props.roleField}
        stageLabel={props.stageLabel}
      />

      <div className={props.variant === "workspace" ? "grid gap-14 xl:grid-cols-[minmax(0,1fr)_360px]" : "grid gap-12"}>
        <div className="grid gap-14">
          <FounderNoteAboutSection aboutField={props.aboutField} canEdit={props.canEdit} />

          <SurfaceSection>
            <FounderBackgroundListField
              canEdit={props.canEdit}
              kind="experience"
              label={props.experienceField.label}
              onSave={props.experienceField.save}
              placeholder={props.experienceField.placeholder}
              saving={props.experienceField.saving}
              value={props.experienceField.value}
              variant={props.variant}
            />
          </SurfaceSection>

          <SurfaceSection>
            <FounderBackgroundListField
              canEdit={props.canEdit}
              kind="education"
              label={props.educationField.label}
              onSave={props.educationField.save}
              placeholder={props.educationField.placeholder}
              saving={props.educationField.saving}
              value={props.educationField.value}
              variant={props.variant}
            />
          </SurfaceSection>
        </div>

        {props.variant === "workspace" ? rail : null}
      </div>

      {props.variant !== "workspace" ? rail : null}
    </div>
  );
}
