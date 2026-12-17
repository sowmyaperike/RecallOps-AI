import unittest
from unittest.mock import patch
from types import SimpleNamespace
from recallops_pro import engine as e

class FakeHindsight:
    retained=[]
    def retain(self, **kwargs):
        self.retained.append(kwargs)
    def recall(self, **kwargs):
        return SimpleNamespace(results=[SimpleNamespace(id="mock-id",text="Synthetic sandbox: connection leak resolved by patching connection release.")])
    def close(self):
        pass

class TestEngine(unittest.TestCase):
    def test_recovery_and_retain_gate(self):
        state=e.new_case("INC-001")
        with self.assertRaises(ValueError): e.retain(state)
        with self.assertRaises(ValueError): e.apply_action(state,"patch_pool")
        e.apply_action(state,"restart",True)
        self.assertEqual(state["state"],"open")
        e.apply_action(state,"patch_pool",True)
        self.assertEqual(state["state"],"mitigated")
        with self.assertRaises(ValueError): e.retain(state)
        e.apply_action(state,"verify")
        self.assertEqual(state["state"],"verified")
        with patch.object(e,"_hindsight",return_value=FakeHindsight()):
            e.retain(state)
        self.assertTrue(state["saved"])
        self.assertIn(e.TAG,FakeHindsight.retained[-1]["tags"])
        self.assertIn("SYNTHETIC",FakeHindsight.retained[-1]["content"])
        with self.assertRaises(ValueError): e.retain(state)

    def test_each_scenario(self):
        for case in e.CASE_LIST:
            state=e.new_case(case["id"])
            e.apply_action(state,"verify")
            self.assertEqual(state["state"],"open")
            e.apply_action(state,case["fix"],True)
            e.apply_action(state,"verify")
            self.assertEqual(state["state"],"verified")

    def test_comparison_and_action_whitelist(self):
        response='{"summary":"Payment errors","hypothesis":"connection leak","rationale":"Check pool.","recommended_action":"FORBIDDEN","evidence_refs":[1,99],"checks":["Inspect pool"],"uncertainty":"Not confirmed"}'
        with patch.object(e,"call_model",return_value=response), patch.object(e,"_hindsight",return_value=FakeHindsight()):
            state=e.new_case("INC-004")
            baseline=e.analyze(state,False)
            memory=e.analyze(state,True)
        self.assertEqual(baseline["memories"],[])
        self.assertEqual(memory["evidence_refs"],[1])
        self.assertFalse(memory["action_validated"])
        self.assertEqual(memory["recommended_action"],"inspect_pool")
        self.assertTrue(memory["cause_mentioned"])

if __name__=="__main__": unittest.main()
