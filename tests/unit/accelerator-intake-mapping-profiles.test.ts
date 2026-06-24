import { describe, expect, it } from "vitest";
import {
  getAcceleratorIntakeMappingProfile,
  listLowSignalFounderIntakeFieldsForProfile,
  listMissingFounderIntakeFieldsForProfile,
  mapAcceleratorIntakePayloadToPatchForProfile,
  normalizeAcceleratorIntakePayloadForProfile,
} from "@/lib/accelerator/productization";

describe("accelerator intake mapping profiles", () => {
  it("normalizes profile aliases before the canonical mapper runs", () => {
    const profile = getAcceleratorIntakeMappingProfile("generic_founder_networking_v1");
    expect(profile).not.toBeNull();

    const normalized = normalizeAcceleratorIntakePayloadForProfile({
      companyName: "Lighthouse Labs",
      openTo: ["Mentors"],
      stage: "MVP",
      founderBio: "Operator turned founder building tools for teams.",
    }, profile!);

    expect(normalized.startupName).toBe("Lighthouse Labs");
    expect(normalized.openToSelections).toEqual(["Mentors"]);
    expect(normalized.startupStage).toBe("MVP");
  });

  it("supports a lighter generic required-signal posture than the BFN intake profile", () => {
    const bfnProfile = getAcceleratorIntakeMappingProfile("bfn_founder_intake_v1");
    const genericProfile = getAcceleratorIntakeMappingProfile("generic_founder_networking_v1");
    expect(bfnProfile).not.toBeNull();
    expect(genericProfile).not.toBeNull();

    const sparsePayload = {
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      contactPhoneNumber: "555-0101",
      mailingAddress: "Toronto, ON",
      cohortAcceptedInto: "Spring 2026",
      founderBio: "Founder",
      founderStrengths: ["Product"],
      founderGrowthAreas: ["Sales"],
      startupName: "Analytical Engine",
      industryAffiliation: ["AI"],
      companyBioElevatorPitch: "Decision-support tools for modern operators.",
      businessModel: "B2B SaaS",
      startupStage: "MVP",
      revenueStatus: "Pre-revenue",
      topGoals: ["Land pilot"],
      milestones: ["Secure 3 design partners"],
      challenges: "Sharpen positioning",
      supportRanking: ["Go-to-Market/Sales Strategy"],
      supportQuestions: ["How should we frame our pilot motion?"],
      mentorExpertiseNeeded: ["Enterprise sales"],
      openToSelections: ["Mentors"],
      founderQualitiesSought: ["Warm introductions"],
      founderQualitiesDetails: "Looking for enterprise operators who can challenge our GTM.",
      workingStyle: "Collaborative",
      personalDevelopmentGoals: ["Executive presence"],
      successfulProgramExperience: "A strong investor and customer-ready story.",
      programExpectations: "Warm customer introductions and sharper GTM feedback.",
    };

    expect(listMissingFounderIntakeFieldsForProfile(sparsePayload, genericProfile!)).toEqual([]);
    expect(listMissingFounderIntakeFieldsForProfile(sparsePayload, bfnProfile!)).toContain(
      "uoftStudentNumberAndAffiliation",
    );
  });

  it("limits low-signal validation to the active profile's required fields", () => {
    const genericProfile = getAcceleratorIntakeMappingProfile("generic_founder_networking_v1");
    expect(genericProfile).not.toBeNull();

    const lowSignal = listLowSignalFounderIntakeFieldsForProfile({
      founderBio: "idk",
      startupName: "Test Startup",
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      contactPhoneNumber: "555-0101",
      mailingAddress: "Toronto, ON",
      cohortAcceptedInto: "Spring 2026",
      founderStrengths: ["Product"],
      founderGrowthAreas: ["Sales"],
      industryAffiliation: ["AI"],
      companyBioElevatorPitch: "Decision-support tools for modern operators.",
      businessModel: "B2B SaaS",
      startupStage: "MVP",
      revenueStatus: "Pre-revenue",
      topGoals: ["Land pilot"],
      milestones: ["Secure 3 design partners"],
      challenges: "Sharpen positioning",
      supportRanking: ["Go-to-Market/Sales Strategy"],
      supportQuestions: ["How should we frame our pilot motion?"],
      mentorExpertiseNeeded: ["Enterprise sales"],
      openToSelections: ["Mentors"],
      founderQualitiesSought: ["Warm introductions"],
      founderQualitiesDetails: "Looking for enterprise operators who can challenge our GTM.",
      workingStyle: "Collaborative",
      personalDevelopmentGoals: ["Executive presence"],
      successfulProgramExperience: "A strong investor and customer-ready story.",
      programExpectations: "Warm customer introductions and sharper GTM feedback.",
      shirtSize: "idk",
    }, genericProfile!);

    expect(lowSignal).toContain("founderBio");
    expect(lowSignal).not.toContain("shirtSize");
  });

  it("still maps through the shared canonical patch builder", () => {
    const profile = getAcceleratorIntakeMappingProfile("generic_founder_networking_v1");
    expect(profile).not.toBeNull();

    const patch = mapAcceleratorIntakePayloadToPatchForProfile({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      contactPhoneNumber: "555-0101",
      mailingAddress: "Toronto, ON",
      cohortAcceptedInto: "Spring 2026",
      founderBio: "Operator turned founder building tools for teams.",
      founderStrengths: ["Product"],
      founderGrowthAreas: ["Sales"],
      companyName: "Analytical Engine",
      industryAffiliation: ["AI"],
      companyBioElevatorPitch: "Decision-support tools for modern operators.",
      businessModel: "B2B SaaS",
      stage: "MVP",
      revenueStatus: "Pre-revenue",
      topGoals: ["Land pilot"],
      milestones: ["Secure 3 design partners"],
      challenges: "Sharpen positioning",
      supportRanking: ["Go-to-Market/Sales Strategy"],
      supportQuestions: ["How should we frame our pilot motion?"],
      mentorExpertiseNeeded: ["Enterprise sales"],
      openTo: ["Mentors"],
      founderQualitiesSought: ["Warm introductions"],
      founderQualitiesDetails: "Looking for enterprise operators who can challenge our GTM.",
      workingStyle: "Collaborative",
      personalDevelopmentGoals: ["Executive presence"],
      successfulProgramExperience: "A strong investor and customer-ready story.",
      programExpectations: "Warm customer introductions and sharper GTM feedback.",
    }, profile!);

    expect(patch.founder.name).toBe("Ada Lovelace");
    expect(patch.startup.name).toBe("Analytical Engine");
    expect(patch.networking.openTo).toEqual(["Mentors"]);
    expect(patch.startup.stage).toBe("MVP");
  });
});
