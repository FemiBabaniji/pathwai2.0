import {
  AcceleratorWorkspaceWidgetCard,
  AcceleratorWorkspaceWidgetList,
  AcceleratorWorkspaceWidgetMetric,
  AcceleratorWorkspaceWidgetSampleRow,
  AcceleratorWorkspaceWidgetTrend,
} from "../AcceleratorWorkspaceWidgetPreview";
import { workspacePreviewClassNames } from "../AcceleratorWorkspaceBuilderTokens";
import type {
  PortalWidgetCardModel,
  PortalWidgetTokenRender,
} from "./types";

export function PortalWidgetCardMechanism({
  model,
  onClick,
  renderToken,
}: {
  model: PortalWidgetCardModel;
  onClick?: () => void;
  renderToken: PortalWidgetTokenRender;
}) {
  if (model.appearance === "feature") {
    return <PortalFeatureWidgetCard model={model} onClick={onClick} renderToken={renderToken} />;
  }

  if (model.kind === "metric") {
    return (
      <AcceleratorWorkspaceWidgetMetric
        caption={renderToken(model.selected ? model.value : model.caption)}
        icon={model.icon}
        onClick={onClick}
        primitive={renderToken(model.primitive)}
        selected={model.selected}
        title={model.title}
        tone={model.tone}
        value={renderToken(model.value)}
        viewport={model.viewport}
      />
    );
  }

  if (model.kind === "trend") {
    return (
      <AcceleratorWorkspaceWidgetTrend
        icon={model.icon}
        onClick={onClick}
        primitive={renderToken(model.primitive)}
        selected={model.selected}
        title={model.title}
        viewport={model.viewport}
      />
    );
  }

  return (
    <AcceleratorWorkspaceWidgetList
      body={renderToken(model.body)}
      icon={model.icon}
      onClick={onClick}
      primitive={renderToken(model.caption ?? model.primitive)}
      selected={model.selected}
      size={model.size}
      title={model.title}
      tone={model.tone}
      viewport={model.viewport}
    >
      {model.rows.map((row) => (
        <AcceleratorWorkspaceWidgetSampleRow
          key={`${model.id}.${row.label}`}
          label={row.label}
          value={renderToken(row.value)}
        />
      ))}
    </AcceleratorWorkspaceWidgetList>
  );
}

function PortalFeatureWidgetCard({
  model,
  onClick,
  renderToken,
}: {
  model: PortalWidgetCardModel;
  onClick?: () => void;
  renderToken: PortalWidgetTokenRender;
}) {
  return (
    <AcceleratorWorkspaceWidgetCard onClick={onClick} selected={model.selected} size="full" viewport={model.viewport}>
      <div className={workspacePreviewClassNames.featureContent}>
        <div className={workspacePreviewClassNames.featureAvatar}>{renderToken(model.avatar)}</div>
        <div className={workspacePreviewClassNames.featureBody}>
          <div className={workspacePreviewClassNames.featureEyebrow}>{model.title}</div>
          <div className={workspacePreviewClassNames.featureName}>
            {renderToken(model.headline ?? model.value)}
          </div>
          {model.body ? <div className={workspacePreviewClassNames.featureBio}>{renderToken(model.body)}</div> : null}
          {model.chips?.length ? (
            <div className={workspacePreviewClassNames.featureTags}>
              {model.chips.map((chip, index) => (
                <span
                  className={[
                    workspacePreviewClassNames.featureTag,
                    index === 0 ? workspacePreviewClassNames.featureTagAccent : "",
                  ].filter(Boolean).join(" ")}
                  key={`${model.id}.chip.${chip.label}`}
                >
                  {renderToken(chip.value)}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </AcceleratorWorkspaceWidgetCard>
  );
}
