// Mock for vscode module
// This provides a complete mock that works with ThemeApplicator tests

// Configuration mock with update method
export const mockUpdate = jest.fn().mockResolvedValue(undefined)

// Workspace configuration that returns a mock config object
export const workspace = {
  getConfiguration: jest.fn(() => ({
    update: mockUpdate,
  })),
  onDidChangeConfiguration: jest.fn(() => ({ dispose: jest.fn() })),
}

export const ConfigurationTarget = {
  Global:          1,
  Workspace:       2,
  WorkspaceFolder: 3,
} as const

export const window = {
  showErrorMessage: jest.fn(),
}

// Re-export for backward compatibility
export default {
  workspace,
  window,
  ConfigurationTarget,
}
