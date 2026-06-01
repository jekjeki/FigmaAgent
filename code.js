figma.showUI(__html__, { width: 380, height: 580 });

function log(msg) {
  console.log('[FigmaAgent] ' + msg);
}

function getSelectionInfo() {
  const sel = figma.currentPage.selection;
  if (sel.length === 0) return { type: 'none', count: 0 };
  return {
    type: 'selection',
    count: sel.length,
    items: sel.map(function(n) {
      return {
        id: n.id, name: n.name, type: n.type,
        x: n.x, y: n.y, width: n.width, height: n.height
      };
    })
  };
}

function sendToUI(msg) {
  figma.ui.postMessage(msg);
}

function findNodeById(id, root) {
  if (root.id === id) return root;
  if (root.children) {
    for (var i = 0; i < root.children.length; i++) {
      var found = findNodeById(id, root.children[i]);
      if (found) return found;
    }
  }
  return null;
}

function appendToParent(node, parentId) {
  if (parentId) {
    var parent = findNodeById(parentId, figma.root);
    if (parent && typeof parent.appendChild === 'function') {
      parent.appendChild(node);
    } else {
      figma.currentPage.appendChild(node);
    }
  } else {
    figma.currentPage.appendChild(node);
  }
  figma.currentPage.selection = [node];
  figma.viewport.scrollAndZoomIntoView([node]);
}

async function executeCommand(cmd) {
  log('Executing: ' + cmd.type);

  try {
    switch (cmd.type) {

      case 'ping':
        return {
          status: 'ok',
          timestamp: Date.now(),
          pageName: figma.currentPage.name,
          selectionInfo: JSON.stringify(getSelectionInfo())
        };

      case 'get_page_info':
        return {
          status: 'ok',
          pageName: figma.currentPage.name,
          selectionInfo: JSON.stringify(getSelectionInfo()),
          page: {
            name: figma.currentPage.name,
            id: figma.currentPage.id,
            selection: getSelectionInfo()
          }
        };

      case 'create_rectangle': {
        var rect = figma.createRectangle();
        rect.x = cmd.x || 0;
        rect.y = cmd.y || 0;
        rect.resize(cmd.width || 100, cmd.height || 100);
        if (cmd.fills) rect.fills = cmd.fills;
        if (cmd.strokes) rect.strokes = cmd.strokes;
        if (cmd.name) rect.name = cmd.name;
        if (cmd.cornerRadius) rect.cornerRadius = cmd.cornerRadius;
        if (cmd.opacity !== undefined) rect.opacity = cmd.opacity;
        if (cmd.layoutAlign) rect.layoutAlign = cmd.layoutAlign;
        if (cmd.layoutGrow !== undefined) rect.layoutGrow = cmd.layoutGrow;
        appendToParent(rect, cmd.parent);
        return { status: 'ok', id: rect.id, name: rect.name, type: 'rectangle' };
      }

      case 'create_ellipse': {
        // BLOCKED: Ellipses/circles are not allowed to prevent random decorative shapes
        log('BLOCKED: create_ellipse is disabled to prevent decorative shapes');
        return { status: 'blocked', message: 'Ellipses are not allowed. Use rectangles with cornerRadius instead.' };
      }

      case 'create_line': {
        var line = figma.createLine();
        line.x = cmd.x || 0;
        line.y = cmd.y || 0;
        line.resize(cmd.length || 100);
        if (cmd.strokes) line.strokes = cmd.strokes;
        if (cmd.name) line.name = cmd.name;
        appendToParent(line, cmd.parent);
        return { status: 'ok', id: line.id, name: line.name, type: 'line' };
      }

      case 'create_text': {
        var fontName = cmd.fontName || { family: 'Inter', style: 'Regular' };
        // Try to load requested font, fallback to Inter if it fails
        try {
          await figma.loadFontAsync(fontName);
        } catch (fontErr) {
          log('Font not found: ' + JSON.stringify(fontName) + ', falling back to Inter');
          fontName = { family: 'Inter', style: 'Regular' };
          await figma.loadFontAsync(fontName);
        }
        var txt = figma.createText();
        txt.x = cmd.x || 0;
        txt.y = cmd.y || 0;
        txt.fontName = fontName;
        txt.fontSize = cmd.fontSize || 16;
        txt.characters = cmd.text || cmd.characters || 'Text';
        if (cmd.fills) txt.fills = cmd.fills;
        if (cmd.name) txt.name = cmd.name;
        if (cmd.textAlignHorizontal) txt.textAlignHorizontal = cmd.textAlignHorizontal;
        if (cmd.textAlignVertical) txt.textAlignVertical = cmd.textAlignVertical;
        if (cmd.opacity !== undefined) txt.opacity = cmd.opacity;
        if (cmd.width) txt.resize(cmd.width, txt.height);
        if (cmd.layoutAlign) txt.layoutAlign = cmd.layoutAlign;
        if (cmd.layoutGrow !== undefined) txt.layoutGrow = cmd.layoutGrow;
        appendToParent(txt, cmd.parent);
        return { status: 'ok', id: txt.id, name: txt.name, type: 'text' };
      }

      case 'create_frame': {
        var frame = figma.createFrame();
        frame.x = cmd.x || 0;
        frame.y = cmd.y || 0;
        frame.resize(cmd.width || 375, cmd.height || 812);
        if (cmd.fills) frame.fills = cmd.fills;
        if (cmd.name) frame.name = cmd.name;
        if (cmd.clipsContent !== undefined) frame.clipsContent = cmd.clipsContent;
        if (cmd.layoutMode) frame.layoutMode = cmd.layoutMode;
        if (cmd.counterAxisSizingMode) frame.counterAxisSizingMode = cmd.counterAxisSizingMode;
        if (cmd.primaryAxisSizingMode) frame.primaryAxisSizingMode = cmd.primaryAxisSizingMode;
        if (cmd.primaryAxisAlignItems) frame.primaryAxisAlignItems = cmd.primaryAxisAlignItems;
        if (cmd.counterAxisAlignItems) frame.counterAxisAlignItems = cmd.counterAxisAlignItems;
        if (cmd.paddingLeft !== undefined) frame.paddingLeft = cmd.paddingLeft;
        if (cmd.paddingRight !== undefined) frame.paddingRight = cmd.paddingRight;
        if (cmd.paddingTop !== undefined) frame.paddingTop = cmd.paddingTop;
        if (cmd.paddingBottom !== undefined) frame.paddingBottom = cmd.paddingBottom;
        if (cmd.itemSpacing !== undefined) frame.itemSpacing = cmd.itemSpacing;
        if (cmd.cornerRadius) frame.cornerRadius = cmd.cornerRadius;
        if (cmd.opacity !== undefined) frame.opacity = cmd.opacity;
        // Support for auto-layout child sizing
        if (cmd.layoutAlign) frame.layoutAlign = cmd.layoutAlign;
        if (cmd.layoutGrow !== undefined) frame.layoutGrow = cmd.layoutGrow;
        appendToParent(frame, cmd.parent);
        return { status: 'ok', id: frame.id, name: frame.name, type: 'frame' };
      }

      case 'create_component': {
        var comp = figma.createComponent();
        comp.x = cmd.x || 0;
        comp.y = cmd.y || 0;
        comp.resize(cmd.width || 100, cmd.height || 100);
        if (cmd.fills) comp.fills = cmd.fills;
        if (cmd.name) comp.name = cmd.name;
        appendToParent(comp, cmd.parent);
        return { status: 'ok', id: comp.id, name: comp.name, type: 'component' };
      }

      case 'group_selection': {
        var sel = figma.currentPage.selection;
        if (sel.length < 2) return { status: 'error', message: 'Need at least 2 elements to group' };
        var group = figma.group(sel, figma.currentPage);
        figma.currentPage.selection = [group];
        return { status: 'ok', id: group.id, type: 'group', childCount: sel.length };
      }

      case 'delete_selected': {
        var sel2 = figma.currentPage.selection;
        var count = sel2.length;
        for (var i = 0; i < sel2.length; i++) { sel2[i].remove(); }
        return { status: 'ok', removed: count };
      }

      case 'set_fill': {
        var sel3 = figma.currentPage.selection;
        if (sel3.length === 0) return { status: 'error', message: 'No selection' };
        for (var j = 0; j < sel3.length; j++) { sel3[j].fills = cmd.fills; }
        return { status: 'ok', affected: sel3.length };
      }

      case 'resize_selected': {
        var sel4 = figma.currentPage.selection;
        if (sel4.length === 0) return { status: 'error', message: 'No selection' };
        for (var k = 0; k < sel4.length; k++) { sel4[k].resize(cmd.width || sel4[k].width, cmd.height || sel4[k].height); }
        return { status: 'ok', affected: sel4.length };
      }

      case 'move_selected': {
        var sel5 = figma.currentPage.selection;
        if (sel5.length === 0) return { status: 'error', message: 'No selection' };
        for (var m = 0; m < sel5.length; m++) { sel5[m].x = cmd.x !== undefined ? cmd.x : sel5[m].x; sel5[m].y = cmd.y !== undefined ? cmd.y : sel5[m].y; }
        return { status: 'ok', affected: sel5.length };
      }

      case 'add_page': {
        var page = figma.createPage();
        if (cmd.name) page.name = cmd.name;
        figma.root.appendChild(page);
        return { status: 'ok', id: page.id, name: page.name };
      }

      case 'switch_page': {
        var targetPage = null;
        for (var p = 0; p < figma.root.children.length; p++) {
          if (figma.root.children[p].id === cmd.pageId || figma.root.children[p].name === cmd.pageName) {
            targetPage = figma.root.children[p];
            break;
          }
        }
        if (!targetPage) return { status: 'error', message: 'Page not found' };
        figma.currentPage = targetPage;
        return { status: 'ok', name: targetPage.name, id: targetPage.id };
      }

      case 'list_pages': {
        var pages = [];
        for (var q = 0; q < figma.root.children.length; q++) {
          pages.push({ id: figma.root.children[q].id, name: figma.root.children[q].name });
        }
        return {
          status: 'ok',
          pageName: figma.currentPage.name,
          selectionInfo: JSON.stringify(getSelectionInfo()),
          pages: pages
        };
      }

      case 'get_children': {
        var target = cmd.nodeId
          ? findNodeById(cmd.nodeId, figma.root)
          : figma.currentPage;
        if (!target || !target.children) return { status: 'error', message: 'Node not found or has no children' };
        var children = [];
        for (var c = 0; c < target.children.length; c++) {
          var ch = target.children[c];
          var fillColor = null;
          var strokeColor = null;
          if (ch.fills && ch.fills.length > 0 && ch.fills[0].type === 'SOLID' && ch.fills[0].color) {
            fillColor = { r: ch.fills[0].color.r, g: ch.fills[0].color.g, b: ch.fills[0].color.b, a: ch.fills[0].opacity || 1 };
          }
          if (ch.strokes && ch.strokes.length > 0 && ch.strokes[0].type === 'SOLID' && ch.strokes[0].color) {
            strokeColor = { r: ch.strokes[0].color.r, g: ch.strokes[0].color.g, b: ch.strokes[0].color.b };
          }
          children.push({
            id: ch.id, name: ch.name, type: ch.type,
            x: ch.x, y: ch.y, width: ch.width, height: ch.height,
            fill: fillColor, stroke: strokeColor
          });
        }
        return { status: 'ok', nodeId: target.id, name: target.name, children: children };
      }

      case 'create_svg_icon': {
        if (!cmd.svg) return { status: 'error', message: 'SVG string required' };
        var svgNode = figma.createNodeFromSvg(cmd.svg);
        svgNode.x = cmd.x || 0;
        svgNode.y = cmd.y || 0;
        if (cmd.name) svgNode.name = cmd.name;
        appendToParent(svgNode, cmd.parent);
        return { status: 'ok', id: svgNode.id, name: svgNode.name, type: 'svg' };
      }

      case 'set_effect_shadow': {
        var sel6 = figma.currentPage.selection;
        if (sel6.length === 0) return { status: 'error', message: 'No selection' };
        var shadow = {
          type: cmd.shadowType || 'DROP_SHADOW',
          color: cmd.color || { r: 0, g: 0, b: 0, a: 0.15 },
          offset: cmd.offset || { x: 0, y: 4 },
          radius: cmd.radius || 8,
          spread: cmd.spread || 0,
          visible: true,
          blendMode: 'NORMAL'
        };
        for (var s = 0; s < sel6.length; s++) {
          sel6[s].effects = (sel6[s].effects || []).concat([shadow]);
        }
        return { status: 'ok', affected: sel6.length };
      }

      case 'export_screenshot': {
        // Export current page or selection as PNG
        var nodesToExport = figma.currentPage.selection.length > 0
          ? figma.currentPage.selection
          : figma.currentPage.children;

        if (nodesToExport.length === 0) {
          return { status: 'error', message: 'No nodes to export' };
        }

        // Get bounds of all nodes
        var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (var i = 0; i < nodesToExport.length; i++) {
          var node = nodesToExport[i];
          if (node.absoluteBoundingBox) {
            var box = node.absoluteBoundingBox;
            minX = Math.min(minX, box.x);
            minY = Math.min(minY, box.y);
            maxX = Math.max(maxX, box.x + box.width);
            maxY = Math.max(maxY, box.y + box.height);
          }
        }

        // Calculate dimensions and scale to fit within 4000px (safe margin under 8000 limit)
        var width = maxX - minX;
        var height = maxY - minY;
        var maxDimension = Math.max(width, height);
        var scale = Math.min(0.5, 4000 / maxDimension); // Max 4000px output
        scale = Math.max(0.1, scale); // Min 10% scale

        log('Screenshot dimensions: ' + width + 'x' + height + ', scale: ' + scale);

        // Create a temporary frame to export
        var exportNode = nodesToExport.length === 1 ? nodesToExport[0] : figma.currentPage;

        try {
          var bytes = await exportNode.exportAsync({
            format: 'PNG',
            constraint: { type: 'SCALE', value: scale }
          });

          // Convert to base64
          var base64 = figma.base64Encode(bytes);

          return {
            status: 'ok',
            image: base64,
            width: width,
            height: height,
            scale: scale,
            nodeCount: nodesToExport.length
          };
        } catch (exportErr) {
          return { status: 'error', message: 'Export failed: ' + exportErr.message };
        }
      }

      default:
        return { status: 'error', message: 'Unknown command: ' + cmd.type };
    }
  } catch (e) {
    log('Error executing ' + cmd.type + ': ' + e.message);
    return { status: 'error', message: e.message };
  }
}

// Handle commands from ui.html
figma.ui.onmessage = function(msg) {
  if (msg.type === 'execute_command') {
    log('Received command from UI: ' + msg.command.type);

    executeCommand(msg.command).then(function(result) {
      result.pageName = figma.currentPage.name;
      result.selectionInfo = JSON.stringify(getSelectionInfo());

      sendToUI({
        type: 'command_result',
        id: msg.id,
        commandType: msg.command.type,
        result: result
      });
    }).catch(function(error) {
      log('Unhandled error in executeCommand: ' + error.message);
      sendToUI({
        type: 'command_result',
        id: msg.id,
        commandType: msg.command.type,
        result: { status: 'error', message: 'Unhandled error: ' + error.message }
      });
    });
  }
};
