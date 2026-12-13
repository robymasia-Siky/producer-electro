# ProducerElectroAbleton - Ableton Live MIDI Remote Script (compatible with AbletonMCP TCP JSON protocol)
# Install into:
#   Windows: %APPDATA%\Ableton\Live <version>\Preferences\User Remote Scripts\ProducerElectroAbleton\__init__.py
#   macOS:   ~/Library/Preferences/Ableton/Live <version>/User Remote Scripts/ProducerElectroAbleton/__init__.py
# Then in Ableton Live -> Settings/Preferences -> Link, Tempo & MIDI -> Control Surface: ProducerElectroAbleton

from __future__ import absolute_import, print_function, unicode_literals
import json
import socket
import threading
import time
import Queue as queue_mod  # Python 2/Live 10 fallback handled below
except_import = False
try:
    import queue as queue_mod
except ImportError:
    pass

from _Framework.ControlSurface import ControlSurface

DEFAULT_PORT = 9877


class ProducerElectroAbleton(ControlSurface):
    def __init__(self, c_instance):
        super(ProducerElectroAbleton, self).__init__(c_instance)
        self._song = self.song()
        self._running = True
        self._server_socket = None
        self._thread = None
        self._start_server()
        self.show_message("Producer Electro Bridge ready on port %d" % DEFAULT_PORT)

    def disconnect(self):
        self._running = False
        try:
            if self._server_socket:
                self._server_socket.close()
        except Exception:
            pass
        super(ProducerElectroAbleton, self).disconnect()

    def _start_server(self):
        try:
            self._server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            self._server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            self._server_socket.bind(("127.0.0.1", DEFAULT_PORT))
            self._server_socket.listen(5)
            self._server_socket.settimeout(1.0)
            self._thread = threading.Thread(target=self._accept_loop)
            self._thread.daemon = True
            self._thread.start()
        except Exception as exc:
            self.log_message("ProducerElectroAbleton server error: " + str(exc))

    def _accept_loop(self):
        while self._running:
            try:
                client, _addr = self._server_socket.accept()
                t = threading.Thread(target=self._handle_client, args=(client,))
                t.daemon = True
                t.start()
            except socket.timeout:
                continue
            except Exception:
                break

    def _handle_client(self, client):
        try:
            client.settimeout(5.0)
            chunks = []
            while True:
                data = client.recv(65536)
                if not data:
                    break
                chunks.append(data.decode("utf-8"))
                joined = "".join(chunks)
                try:
                    cmd = json.loads(joined)
                    break
                except ValueError:
                    continue

            if not chunks:
                return
            cmd = json.loads("".join(chunks))
            response = self._execute_on_main_thread(cmd)
            client.sendall((json.dumps(response) + "\n").encode("utf-8"))
        except Exception as exc:
            try:
                client.sendall(json.dumps({"status": "error", "message": str(exc)}).encode("utf-8"))
            except Exception:
                pass
        finally:
            try:
                client.close()
            except Exception:
                pass

    def _execute_on_main_thread(self, cmd):
        result_box = {}
        done_event = threading.Event()

        def task():
            try:
                result_box["res"] = self._dispatch(cmd)
            except Exception as exc:
                result_box["res"] = {"status": "error", "message": str(exc)}
            finally:
                done_event.set()

        self.schedule_message(0, task)
        done_event.wait(8.0)
        return result_box.get("res", {"status": "error", "message": "Ableton main thread timeout"})

    def _dispatch(self, cmd):
        cmd_type = cmd.get("type", "")
        params = cmd.get("params", {}) or {}
        song = self._song

        if cmd_type == "get_session_info":
            tracks = []
            for idx, tr in enumerate(song.tracks):
                tracks.append({
                    "index": idx,
                    "name": tr.name,
                    "has_midi_input": getattr(tr, "has_midi_input", False),
                    "has_audio_input": getattr(tr, "has_audio_input", False),
                    "devices": [d.name for d in tr.devices],
                })
            return {
                "status": "success",
                "result": {
                    "tempo": song.tempo,
                    "signature_numerator": song.signature_numerator,
                    "signature_denominator": song.signature_denominator,
                    "track_count": len(song.tracks),
                    "tracks": tracks,
                    "master_devices": [d.name for d in song.master_track.devices],
                },
            }

        if cmd_type == "set_tempo":
            bpm = float(params.get("tempo", 128.0))
            song.tempo = max(20.0, min(999.0, bpm))
            return {"status": "success", "result": {"tempo": song.tempo}}

        if cmd_type == "create_midi_track":
            index = int(params.get("index", -1))
            tr = song.create_midi_track(index)
            if params.get("name"):
                tr.name = str(params["name"])
            new_idx = list(song.tracks).index(tr)
            return {"status": "success", "result": {"index": new_idx, "name": tr.name}}

        if cmd_type == "create_audio_track":
            index = int(params.get("index", -1))
            tr = song.create_audio_track(index)
            if params.get("name"):
                tr.name = str(params["name"])
            new_idx = list(song.tracks).index(tr)
            return {"status": "success", "result": {"index": new_idx, "name": tr.name}}

        if cmd_type == "set_track_name":
            idx = int(params.get("track_index", 0))
            song.tracks[idx].name = str(params.get("name", "Track"))
            return {"status": "success", "result": {"index": idx, "name": song.tracks[idx].name}}

        if cmd_type == "create_clip":
            tr_idx = int(params.get("track_index", 0))
            clip_idx = int(params.get("clip_index", 0))
            length = float(params.get("length", 4.0))
            slot = song.tracks[tr_idx].clip_slots[clip_idx]
            if slot.has_clip:
                slot.delete_clip()
            slot.create_clip(length)
            if params.get("name"):
                slot.clip.name = str(params["name"])
            return {"status": "success", "result": {"track_index": tr_idx, "clip_index": clip_idx}}

        if cmd_type == "create_audio_clip":
            tr_idx = int(params.get("track_index", 0))
            clip_idx = int(params.get("clip_index", 0))
            file_path = str(params.get("file_path", "")).strip()
            slot = song.tracks[tr_idx].clip_slots[clip_idx]
            if slot.has_clip:
                slot.delete_clip()
            slot.create_audio_clip(file_path)
            if slot.has_clip and params.get("name"):
                slot.clip.name = str(params["name"])
            if slot.has_clip and params.get("warping") is not None:
                slot.clip.warping = bool(params["warping"])
            return {
                "status": "success",
                "result": {
                    "track_index": tr_idx,
                    "clip_index": clip_idx,
                    "loaded": bool(slot.has_clip),
                },
            }

        if cmd_type == "set_device_parameter":
            target = params.get("track_index", 0)
            device_hint = str(params.get("device_name", "")).lower()
            param_hint = str(params.get("parameter_name", "")).lower()
            norm = max(0.0, min(1.0, float(params.get("value", 0.5))))
            is_master = str(target).lower() == "master"
            track = song.master_track if is_master else song.tracks[int(target)]
            for dev in track.devices:
                if device_hint and device_hint not in dev.name.lower():
                    continue
                for p in dev.parameters:
                    if param_hint in p.name.lower():
                        p.value = p.min + norm * (p.max - p.min)
                        return {"status": "success", "result": {"parameter": p.name, "value": p.value}}
            return {"status": "error", "message": "Parameter not found: %s.%s" % (device_hint, param_hint)}

        if cmd_type == "add_notes_to_clip":
            tr_idx = int(params.get("track_index", 0))
            clip_idx = int(params.get("clip_index", 0))
            notes = params.get("notes", [])
            clip = song.tracks[tr_idx].clip_slots[clip_idx].clip
            midi_notes = []
            for n in notes:
                midi_notes.append((
                    int(n.get("pitch", 60)),
                    float(n.get("start_time", 0.0)),
                    float(n.get("duration", 0.25)),
                    int(n.get("velocity", 100)),
                    bool(n.get("mute", False)),
                ))
            clip.set_notes(tuple(midi_notes))
            return {"status": "success", "result": {"added": len(midi_notes)}}

        if cmd_type == "load_device_by_name":
            target = params.get("track_index", 0)
            device_name = str(params.get("device_name", "")).strip()
            is_master = str(target).lower() == "master"
            track = song.master_track if is_master else song.tracks[int(target)]
            song.view.selected_track = track
            loaded = self._load_from_browser(device_name)
            return {"status": "success", "result": {"device": device_name, "loaded": loaded}}

        if cmd_type == "add_clip_automation":
            tr_idx = int(params.get("track_index", 0))
            clip_idx = int(params.get("clip_index", 0))
            device_hint = str(params.get("device_name", "")).lower()
            param_hint = str(params.get("parameter_name", "")).lower()
            points = params.get("points", [])
            track = song.tracks[tr_idx]
            clip = track.clip_slots[clip_idx].clip
            target_param = None
            for dev in track.devices:
                if device_hint and device_hint not in dev.name.lower():
                    continue
                for p in dev.parameters:
                    if param_hint in p.name.lower():
                        target_param = p
                        break
                if target_param is not None:
                    break
            if target_param is None:
                return {"status": "error", "message": "Parameter not found: %s.%s" % (device_hint, param_hint)}
            env = clip.automation_envelope(target_param)
            if env is None:
                env = clip.create_automation_envelope(target_param)
            inserted = 0
            for pt in points:
                t = float(pt.get("time", 0.0))
                dur = float(pt.get("duration", 0.25))
                norm = max(0.0, min(1.0, float(pt.get("value", 0.5))))
                val = target_param.min + norm * (target_param.max - target_param.min)
                env.insert_step(t, dur, val)
                inserted += 1
            return {"status": "success", "result": {"parameter": target_param.name, "steps": inserted}}

        if cmd_type == "start_playback":
            song.start_playing()
            return {"status": "success", "result": {"playing": True}}

        if cmd_type == "stop_playback":
            song.stop_playing()
            return {"status": "success", "result": {"playing": False}}

        return {"status": "error", "message": "Unknown command: %s" % cmd_type}

    def _load_from_browser(self, query):
        if not query:
            return False
        app_view = self.application().browser
        q_lower = query.lower()
        roots = [
            app_view.audio_effects,
            app_view.instruments,
            app_view.midi_effects,
            app_view.drums,
        ]
        for root in roots:
            item = self._find_browser_item(root, q_lower, depth=0)
            if item is not None:
                app_view.load_item(item)
                return True
        return False

    def _find_browser_item(self, folder, q_lower, depth):
        if folder is None or depth > 3:
            return None
        for child in getattr(folder, "children", []):
            name = (getattr(child, "name", "") or "").lower()
            if getattr(child, "is_loadable", False) and name == q_lower:
                return child
            if getattr(child, "is_loadable", False) and q_lower in name and depth <= 1:
                return child
            if getattr(child, "is_folder", False):
                found = self._find_browser_item(child, q_lower, depth + 1)
                if found is not None:
                    return found
        return None


def create_instance(c_instance):
    return ProducerElectroAbleton(c_instance)
