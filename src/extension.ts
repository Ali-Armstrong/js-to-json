import * as vscode from 'vscode';
import * as vm from 'vm';

export function activate(context: vscode.ExtensionContext) {
    const command = vscode.commands.registerCommand('js-to-json.convert', () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }

        const selection = editor.selection;
        const text = selection.isEmpty
            ? editor.document.getText()
            : editor.document.getText(selection);

        let json: string;
        try {
            json = convertJsToJson(text);
        } catch (err) {
            vscode.window.showErrorMessage(`JS to JSON: ${(err as Error).message}`);
            return;
        }

        editor.edit(editBuilder => {
            if (selection.isEmpty) {
                const fullRange = new vscode.Range(
                    editor.document.positionAt(0),
                    editor.document.positionAt(editor.document.getText().length),
                );
                editBuilder.replace(fullRange, json);
            } else {
                editBuilder.replace(selection, json);
            }
        });
    });

    context.subscriptions.push(command);
}

function convertJsToJson(text: string): string {
    const trimmed = text.trim();

    // Wrap in parens so bare object literals like `{ a: 1 }` are parsed as expressions
    const wrapped = trimmed.startsWith('(') ? trimmed : `(${trimmed})`;

    let obj: unknown;
    try {
        obj = vm.runInNewContext(wrapped, {}, { timeout: 1000 });
    } catch (err) {
        throw new Error(`Could not parse as a JS value: ${(err as Error).message}`);
    }

    if (obj === null || typeof obj !== 'object') {
        throw new Error(`Selection is not an object or array`);
    }

    return JSON.stringify(obj, null, 2);
}

export function deactivate() {}
